import {useCallback, useEffect, useMemo, useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import GameStage from '../components/game/GameStage'
import DialogueBox from '../components/game/DialogueBox'
import GameHud from '../components/game/GameHud'
import NpcChatFooter from '../components/game/NpcChatFooter'
import {
  fetchActiveAvatar,
  fetchNpcChat,
  fetchScene,
  moveTo,
  sendNpcChat,
} from '../utils/gameApi'
import {withJosa, withRo} from '../utils/josa'

// 장면에 들어올 때 보여 줄 대사들. 장소 설명 다음에 NPC 가 건네는 인사가 나온다.
// side: 'left' | 'right' | null(해설)
function buildBeats(scene) {
  const beats = []
  if (scene.place.description) {
    beats.push({side: null, speaker: null, text: scene.place.description})
  }
  scene.npcs.slice(0, 2).forEach((npc, index) => {
    const text = npc.greeting || npc.description
        || `${withJosa(npc.name, '이', '가')} 이곳에 있다.`
    beats.push({
      side: index === 0 ? 'left' : 'right',
      speaker: npc.name,
      npcCode: npc.code,
      text,
    })
  })
  return beats
}

export default function GameScenePage() {
  const {zoneCode} = useParams()
  const navigate = useNavigate()

  const [avatar, setAvatar] = useState(null)
  const [scene, setScene] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [moving, setMoving] = useState(false)
  const [beatIndex, setBeatIndex] = useState(0)

  // 대화 중이면 { npc, side, text, status, lastSent, sending, busy, error, turn }, 아니면 null
  const [chat, setChat] = useState(null)
  const [chatLoading, setChatLoading] = useState(false)
  // 횟수를 다 쓴 NPC 는 횟수가 새로 채워지는 시각(밀리초)까지 말을 걸 수 없다. { npcCode: 시각 }
  const [chatLocks, setChatLocks] = useState({})

  // 처음 들어올 때: 지금 쓰는 캐릭터를 찾고 그 캐릭터의 장면을 불러온다
  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!localStorage.getItem('accessToken')) {
        setError('로그인이 필요합니다.')
        return
      }
      try {
        const active = await fetchActiveAvatar()
        if (!active) {
          setError('캐릭터를 먼저 만들어 주세요.')
          return
        }
        const first = await fetchScene(active.avatarId, zoneCode)
        if (cancelled) return
        setAvatar(active)
        setScene(first)
        setBeatIndex(0)
      } catch (e) {
        if (!cancelled) setError(e.message)
      }
    }
    load()
    return () => { cancelled = true }
  }, [zoneCode])

  const beats = useMemo(() => (scene ? buildBeats(scene) : []), [scene])

  const handleMove = useCallback(async (placeCode) => {
    if (moving || !avatar) return
    setMoving(true)
    setNotice('')
    try {
      const next = await moveTo(avatar.avatarId, zoneCode, placeCode)
      setScene(next)
      setBeatIndex(0)
    } catch (e) {
      setNotice(e.message)
    } finally {
      setMoving(false)
    }
  }, [moving, avatar, zoneCode])

  const handleLeave = useCallback(() => {
    if (avatar && scene) navigate(-1)
    else navigate('/')
  }, [avatar, scene, navigate])

  // NPC 가 자리를 떠난 것 같으면 장면을 새로 불러와 지금 있는 사람들로 바꾼다
  const refreshScene = useCallback(async (message) => {
    setChat(null)
    try {
      const fresh = await fetchScene(avatar.avatarId, zoneCode)
      setScene(fresh)
      setBeatIndex(0)
    } catch (e) {
      setNotice(e.message)
      return
    }
    setNotice(message)
  }, [avatar, zoneCode])

  const startChat = useCallback(async (npc, side) => {
    if (chatLoading || !avatar) return
    setChatLoading(true)
    setNotice('')
    try {
      const data = await fetchNpcChat(avatar.avatarId, zoneCode, npc.code)
      if (data.status.remaining <= 0) {
        setChatLocks((locks) => ({...locks, [npc.code]: new Date(data.status.resetsAt).getTime()}))
        setNotice(`${withJosa(npc.name, '은', '는')} 지금은 바빠 보인다. 잠시 뒤에 다시 와 보자.`)
        return
      }
      // 이어서 말하는 경우 마지막 대답에서 시작하고, 처음이면 인사에서 시작한다
      const lastNpcLine = [...data.history].reverse().find((h) => h.role === 'NPC')
      const text = (lastNpcLine && lastNpcLine.text) || npc.greeting
          || `${withJosa(npc.name, '이', '가')} 당신을 바라본다.`
      setChat({
        npc, side, text, status: data.status, lastSent: '',
        sending: false, busy: false, error: '', turn: 0,
      })
    } catch (e) {
      if (e.code === 'GAME_NPC_NOT_HERE') {
        await refreshScene(`${withJosa(npc.name, '은', '는')} 자리를 떠난 것 같다.`)
      } else {
        setNotice(e.message)
      }
    } finally {
      setChatLoading(false)
    }
  }, [chatLoading, avatar, zoneCode, refreshScene])

  // 말 보내기. 성공하면 true (입력칸을 비운다)
  const handleSend = useCallback(async (message) => {
    if (!chat || chat.sending || !avatar) return false
    const npc = chat.npc
    setChat((c) => ({...c, sending: true, error: ''}))
    try {
      const res = await sendNpcChat(avatar.avatarId, zoneCode, npc.code, message)
      if (res.result === 'REPLY') {
        setChat((c) => ({
          ...c, text: res.reply, status: res.status, lastSent: message,
          sending: false, turn: c.turn + 1,
        }))
      } else {
        // 바쁘다고 둘러대고 자리를 뜬다. 횟수가 채워질 때까지 다시 말 걸 수 없다
        const text = [res.reply, res.farewell].filter(Boolean).join('\n')
        setChatLocks((locks) => ({...locks, [npc.code]: new Date(res.status.resetsAt).getTime()}))
        setChat((c) => ({
          ...c, text, status: res.status, lastSent: message,
          sending: false, busy: true, turn: c.turn + 1,
        }))
      }
      return true
    } catch (e) {
      if (e.code === 'GAME_NPC_NOT_HERE') {
        await refreshScene(`${withJosa(npc.name, '은', '는')} 자리를 떠난 것 같다.`)
      } else {
        setChat((c) => (c ? {...c, sending: false, error: e.message} : c))
      }
      return false
    }
  }, [chat, avatar, zoneCode, refreshScene])

  const closeChat = useCallback(() => setChat(null), [])

  if (error) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-100 p-6">
          <p className="text-gray-700">{error}</p>
          <button
              onClick={() => navigate(-1)}
              className="rounded-lg border border-gray-300 px-4 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            돌아가기
          </button>
        </div>
    )
  }

  if (!scene) {
    return <div className="p-6 text-center text-gray-400">불러오는 중...</div>
  }

  const beat = beats[beatIndex] || null
  const hasMore = beatIndex < beats.length - 1

  // 선택지: NPC 에게 말 걸기, 이동할 수 있는 곳. 상점 같은 것은 서버 기능이 생기면 여기에 더한다
  const now = Date.now()
  const talkChoices = scene.npcs.slice(0, 2).map((npc, index) => {
    const locked = (chatLocks[npc.code] || 0) > now
    return {
      key: `talk-${npc.code}`,
      label: `${npc.name}에게 말 걸기`,
      hint: locked ? '잠시 뒤에' : '',
      disabled: locked || moving || chatLoading,
      onSelect: () => startChat(npc, index === 0 ? 'left' : 'right'),
    }
  })
  const moveChoices = scene.exits.map((exit) => ({
    key: exit.placeCode,
    label: `${withRo(exit.name)} 가기`,
    hint: exit.locked
        ? `Lv.${exit.minLevel} 필요`
        : (exit.apCost > 0 ? `AP ${exit.apCost}` : ''),
    disabled: exit.locked || moving,
    onSelect: () => handleMove(exit.placeCode),
  }))
  const choices = [...talkChoices, ...moveChoices]

  // 대화 중에는 NPC 의 마지막 말이 글상자에 나오고, 선택지 자리에 입력줄이 들어간다
  const chatBeat = chat
      ? {side: chat.side, speaker: chat.npc.name, npcCode: chat.npc.code, text: chat.text}
      : null

  return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black">
        <GameStage
            scene={scene}
            speakerCode={chat ? chat.npc.code : (beat && beat.npcCode ? beat.npcCode : null)}
        >
          <GameHud scene={scene} onLeave={handleLeave} />
          {notice && (
              <div className="absolute inset-x-0 top-[12cqw] mx-auto w-fit rounded-[0.8cqw] bg-red-600/90 px-[2cqw] py-[0.8cqw] text-[2cqw] text-white">
                {notice}
              </div>
          )}
          {chat ? (
              <DialogueBox
                  key={`chat-${chat.npc.code}-${chat.turn}`}
                  beat={chatBeat}
                  hasMore={false}
                  choices={[]}
                  footer={(
                      <NpcChatFooter
                          status={chat.status}
                          lastSent={chat.lastSent}
                          sending={chat.sending}
                          busy={chat.busy}
                          error={chat.error}
                          onSend={handleSend}
                          onClose={closeChat}
                      />
                  )}
              />
          ) : (
              <DialogueBox
                  key={`${scene.place.code}-${beatIndex}`}
                  beat={beat}
                  hasMore={hasMore}
                  choices={choices}
                  onAdvance={() => setBeatIndex((i) => i + 1)}
              />
          )}
        </GameStage>
        <p className="mt-2 text-xs text-gray-500 sm:hidden">
          휴대폰을 가로로 돌리면 더 크게 볼 수 있어요.
        </p>
      </div>
  )
}