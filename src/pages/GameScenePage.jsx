import {useCallback, useEffect, useMemo, useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import GameStage from '../components/game/GameStage'
import DialogueBox from '../components/game/DialogueBox'
import GameHud from '../components/game/GameHud'
import {fetchActiveAvatar, fetchScene, moveTo} from '../utils/gameApi'
import {withJosa, withRo} from '../utils/josa'


// 장면에 들어올 때 보여 줄 대사들. 지금은 화면에서 만들고, 나중에는 서버가 내려준다.
// side: 'left' | 'right' | null(해설)
function buildBeats(scene) {
  const beats = []
  if (scene.place.description) {
    beats.push({side: null, speaker: null, text: scene.place.description})
  }
  scene.npcs.slice(0, 2).forEach((npc, index) => {
    const text = npc.description || `${withJosa(npc.name, '이', '가')} 이곳에 있다.`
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
    navigate(-1)
  }, [navigate])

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

  // 선택지: 이동할 수 있는 곳들. 대화하기, 상점 등은 서버 기능이 생기면 여기에 더한다
  const choices = scene.exits.map((exit) => ({
    key: exit.placeCode,
    label: `${withRo(exit.name)} 가기`,
    hint: exit.locked
        ? `Lv.${exit.minLevel} 필요`
        : (exit.apCost > 0 ? `AP ${exit.apCost}` : ''),
    disabled: exit.locked || moving,
    onSelect: () => handleMove(exit.placeCode),
  }))

  return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black">
        <GameStage scene={scene} speakerCode={beat && beat.npcCode ? beat.npcCode : null}>
          <GameHud scene={scene} onLeave={handleLeave} />
          {notice && (
              <div className="absolute inset-x-0 top-[12cqw] mx-auto w-fit rounded-[0.8cqw] bg-red-600/90 px-[2cqw] py-[0.8cqw] text-[2cqw] text-white">
                {notice}
              </div>
          )}
          <DialogueBox
              key={`${scene.place.code}-${beatIndex}`}
              beat={beat}
              hasMore={hasMore}
              choices={choices}
              onAdvance={() => setBeatIndex((i) => i + 1)}
          />
        </GameStage>
        <p className="mt-2 text-xs text-gray-500 sm:hidden">
          휴대폰을 가로로 돌리면 더 크게 볼 수 있어요.
        </p>
      </div>
  )
}