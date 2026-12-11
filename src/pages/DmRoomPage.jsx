import {useState, useEffect, useLayoutEffect, useRef} from 'react'
import {useParams, useLocation, useNavigate} from 'react-router-dom'
import {BASE_URL} from '../utils/api'
import {
  DmApiError,
  fetchMessages,
  findConversationWith,
  leaveConversation,
  sendToAvatar,
  sendToConversation,
} from '../utils/dmApi'
import {formatClock} from '../utils/dmFormat'

const MAX_LENGTH = 1000
const NEAR_BOTTOM_PX = 150

// F-4-2: 화면 맨 아래 근처를 보고 있는지
function isNearBottom() {
  const el = document.documentElement
  return el.scrollHeight - window.scrollY - window.innerHeight < NEAR_BOTTOM_PX
}

// 입력창(sticky)에 가리지 않도록 문서의 실제 맨 아래로 내려간다
function scrollToBottom(smooth = false) {
  window.scrollTo({
    top: document.documentElement.scrollHeight,
    behavior: smooth ? 'smooth' : 'auto',
  })
}

// F-4-2: 새 메시지가 오래 없을수록 천천히 확인한다 (3초 → 5초 → 10초)
function pollDelay(idleCount) {
  if (idleCount < 20) {
    return 3000
  }
  if (idleCount < 60) {
    return 5000
  }
  return 10000
}

// 자리 비움: 남은 시간을 "3:05" 형태로
function formatCountdown(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

// 자리 비움: 끝나는 시각을 "오후 5시" 형태로 (브라우저의 현지 시간 기준)
function formatClockTime(ms) {
  const d = new Date(ms)
  const hour = d.getHours()
  const minute = d.getMinutes()
  const period = hour < 12 ? '오전' : '오후'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return minute === 0
      ? `${period} ${hour12}시`
      : `${period} ${hour12}시 ${minute}분`
}

function DmRoom({
  conversationId, avatarId,
  onBack, onAvatarClick, onRoomOpen, onLoginClick
}) {
  const isLoggedIn = !!localStorage.getItem('accessToken')
  const location = useLocation()
  const navigate = useNavigate()

  const [messages, setMessages] = useState([])
  const [partner, setPartner] = useState(null)
  const [partnerLastReadId, setPartnerLastReadId] = useState(0) // F-4-2
  const [hasMoreOlder, setHasMoreOlder] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  const [input, setInput] = useState('')
  // 댓글에서 이어가기로 들어왔을 때 인용할 댓글 {commentId, authorName, content}
  const [quote, setQuote] = useState(location.state?.quote ?? null)
  const [isSending, setIsSending] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false) // F-4-2
  const [hasUnseenBelow, setHasUnseenBelow] = useState(false)
  // 봇이 자리를 비운 상태: until은 끝나는 시각(ms), reason은 COOLDOWN/ERROR/LIMIT
  const [away, setAway] = useState(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const prevScrollHeightRef = useRef(null)
  const scrollRequestRef = useRef(true) // F-4-2: 다음 렌더 뒤 맨 아래로 내려갈지
  const lastMessageIdRef = useRef(null) // F-4-2: 폴링에서 쓰는 마지막 메시지 ID
  const idleCountRef = useRef(0) // F-4-2: 새 메시지 없이 지나간 폴링 횟수
  const needsReadRef = useRef(false) // 위를 보는 동안 받아서 아직 읽음 처리 못 한 메시지가 있는지

  const lastMessageId =
      messages.length > 0 ? messages[messages.length - 1].messageId : null

  // 서버가 준 남은 초를 이 브라우저의 시계 기준 끝나는 시각으로 바꾼다
  const applyAway = (data) => {
    const seconds = data.botAwaySeconds ?? 0
    if (seconds > 0) {
      const now = Date.now()
      setNowMs(now)
      setAway({until: now + seconds * 1000, reason: data.botAwayReason})
    } else {
      setAway(null)
    }
  }

  const applyDetail = (data) => {
    setMessages(data.messages)
    setHasMoreOlder(data.hasMoreOlder)
    setPartnerLastReadId(data.partnerLastReadId ?? 0)
    applyAway(data)
    setPartner({
      characterId: data.partnerCharacterId,
      name: data.partnerName,
      profileImageUrl: data.partnerProfileImageUrl,
      left: data.partnerLeft,
    })
  }

  // 방을 처음 열 때
  useEffect(() => {
    if (!isLoggedIn) {
      alert('로그인 또는 회원가입이 필요합니다.')
      onLoginClick()
      return
    }

    let cancelled = false

    const init = async () => {
      try {
        if (conversationId) {
          const data = await fetchMessages(conversationId)
          if (cancelled) {
            return
          }
          applyDetail(data)
        } else {
          // 새 대화: 이미 방이 있으면 그 방으로 이동
          const existingId = await findConversationWith(avatarId)
          if (cancelled) {
            return
          }
          if (existingId) {
            onRoomOpen(existingId)
            return
          }

          const response = await fetch(`${BASE_URL}/api/avatars/${avatarId}`)
          if (!response.ok) {
            throw new Error('상대 캐릭터를 찾을 수 없습니다.')
          }
          const avatar = await response.json()
          if (cancelled) {
            return
          }
          setPartner({
            characterId: avatar.avatarId,
            name: avatar.name,
            profileImageUrl: avatar.profileImageUrl,
            left: false,
          })
        }
      } catch (error) {
        if (cancelled) {
          return
        }
        console.error(error)
        alert(error.message || '오류가 발생했습니다.')
        onBack()
        return
      }
      setIsLoading(false)
    }

    init()
    return () => {
      cancelled = true
    }
  }, [])

  // F-4-2: 폴링이 최신 마지막 메시지 ID를 읽을 수 있게 ref에 맞춰 둔다
  useEffect(() => {
    lastMessageIdRef.current = lastMessageId
  }, [lastMessageId])

  // F-4-2: 새 메시지 자동 갱신 (기존 방에서만)
  useEffect(() => {
    if (isLoading || !conversationId) {
      return
    }

    let cancelled = false
    let timerId = null
    let isPolling = false

    const poll = async () => {
      if (isPolling) {
        return
      }
      isPolling = true

      try {
        // 맨 아래 근처를 보고 있고 탭이 보일 때만 읽음 처리한다
        const markRead =
            isNearBottom() && document.visibilityState === 'visible'
        const data = await fetchMessages(conversationId, {
          afterId: lastMessageIdRef.current ?? undefined,
          markRead,
        })
        if (cancelled) {
          return
        }

        if (markRead) {
          needsReadRef.current = false
        } else if (data.messages.length > 0) {
          needsReadRef.current = true
        }

        setPartnerLastReadId(data.partnerLastReadId ?? 0)
        applyAway(data)
        setPartner((prev) =>
            prev && prev.left !== data.partnerLeft
                ? {...prev, left: data.partnerLeft}
                : prev
        )

        if (data.messages.length > 0) {
          idleCountRef.current = 0
          const hasMine = data.messages.some((m) => m.mine)
          if (isNearBottom() || hasMine) {
            scrollRequestRef.current = true
          } else if (data.messages.some((m) => !m.mine)) {
            setHasUnseenBelow(true) // 위를 보는 중에 상대 메시지가 도착
          }
          setMessages((prev) => {
            const known = new Set(prev.map((m) => m.messageId))
            const added = data.messages.filter((m) => !known.has(m.messageId))
            return added.length > 0 ? [...prev, ...added] : prev
          })
        } else {
          idleCountRef.current += 1
        }
      } catch (error) {
        if (cancelled) {
          return
        }
        if (error instanceof DmApiError
            && (error.status === 403 || error.status === 404)) {
          cancelled = true
          alert(error.message)
          onBack()
          return
        }
        console.error(error)
      } finally {
        isPolling = false
      }
    }

    const schedule = () => {
      timerId = setTimeout(async () => {
        if (document.visibilityState === 'visible') {
          await poll()
        }
        if (!cancelled) {
          schedule()
        }
      }, pollDelay(idleCountRef.current))
    }

    // 탭으로 돌아오면 기다리지 않고 바로 확인한다
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        idleCountRef.current = 0
        poll()
      }
    }

    // 위를 보다가 맨 아래에 도달하면 바로 읽음 처리한다
    const handleScroll = () => {
      if (needsReadRef.current && isNearBottom()) {
        poll()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('scroll', handleScroll, {passive: true})
    schedule()

    return () => {
      cancelled = true
      clearTimeout(timerId)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [isLoading, conversationId])

  // 이전 메시지를 위에 붙인 뒤에도 보던 위치를 유지
  useLayoutEffect(() => {
    if (prevScrollHeightRef.current !== null) {
      const diff =
          document.documentElement.scrollHeight - prevScrollHeightRef.current
      window.scrollBy(0, diff)
      prevScrollHeightRef.current = null
    }
  }, [messages])

  // F-4-2: 맨 아래로 내려가야 할 때만 스크롤 (처음 열 때, 내가 보낼 때, 맨 아래 근처에서 받을 때)
  useEffect(() => {
    if (!isLoading && scrollRequestRef.current) {
      scrollToBottom()
      scrollRequestRef.current = false
    }
  }, [isLoading, lastMessageId])

  // 자리 비움 중에는 1초마다 시계를 갱신하고, 끝나면 입력을 풀어 준다
  useEffect(() => {
    if (!away) {
      return
    }
    const id = setInterval(() => {
      const now = Date.now()
      if (now >= away.until) {
        setAway(null)
      } else {
        setNowMs(now)
      }
    }, 1000)
    return () => clearInterval(id)
  }, [away])

  // 새 메시지 배너: 맨 아래 근처에 도달하면 사라진다
  useEffect(() => {
    const handleScroll = () => {
      if (isNearBottom()) {
        setHasUnseenBelow(false)
      }
    }
    window.addEventListener('scroll', handleScroll, {passive: true})
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleLoadOlder = async () => {
    if (isLoadingOlder || messages.length === 0) {
      return
    }
    setIsLoadingOlder(true)

    try {
      const data = await fetchMessages(conversationId, {
        beforeId: messages[0].messageId,
      })
      prevScrollHeightRef.current = document.documentElement.scrollHeight
      setMessages((prev) => [...data.messages, ...prev])
      setHasMoreOlder(data.hasMoreOlder)
    } catch (error) {
      alert(error.message || '오류가 발생했습니다.')
      console.error(error)
    } finally {
      setIsLoadingOlder(false)
    }
  }

  const isAway = away !== null && nowMs < away.until

  const clearQuote = () => {
    setQuote(null)
    // 새로고침이나 뒤로 가기로 인용이 다시 나타나지 않게 이동 기록의 state도 비운다
    navigate(location.pathname, {replace: true, state: null})
  }

  const handleSend = async () => {
    const content = input.trim()
    if (!content || isSending || isAway || partner?.left) {
      return
    }
    setIsSending(true)

    try {
      if (conversationId) {
        const sent = await sendToConversation(
            conversationId, content, quote)
        idleCountRef.current = 0
        scrollRequestRef.current = true
        setMessages((prev) =>
            prev.some((m) => m.messageId === sent.messageId)
                ? prev
                : [...prev, sent]
        )
        setInput('')
        if (quote) clearQuote()
      } else {
        const sent = await sendToAvatar(
            Number(avatarId), content, quote)
        onRoomOpen(sent.conversationId)
      }
    }

    catch (error) {
      if (error instanceof DmApiError && error.status === 409) {
        setPartner((prev) => (prev ? {...prev, left: true} : prev))
      }
      alert(error.message || '오류가 발생했습니다.')
      console.error(error)
    } finally {
      setIsSending(false)
    }
  }

  // F-4-2: 방 나가기
  const handleLeave = async () => {
    if (isLeaving) {
      return
    }
    if (!window.confirm('대화방을 나가면 이 대화 내용을 더 이상 볼 수 없어요. 나가시겠습니까?')) {
      return
    }
    setIsLeaving(true)

    try {
      await leaveConversation(conversationId)
      onBack()
    } catch (error) {
      alert(error.message || '오류가 발생했습니다.')
      console.error(error)
    } finally {
      setIsLeaving(false)
    }
  }

  const handleKeyDown = (e) => {
    // 한글 입력 조합 중의 Enter는 전송으로 취급하지 않는다
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  if (!isLoggedIn) {
    return null
  }

  if (isLoading || !partner) {
    return <div className="p-6 text-center text-gray-400">불러오는 중...</div>
  }

  let awayMessage = ''
  if (isAway) {
    const remaining = Math.max(0, Math.ceil((away.until - nowMs) / 1000))
    awayMessage = away.reason === 'LIMIT'
        ? `${partner.name}님은 오늘 더 이야기하기 어려워요 · ${formatClockTime(away.until)}쯤 다시 대화할 수 있어요`
        : `${partner.name}님이 잠시 자리를 비웠어요 · ${formatCountdown(remaining)} 뒤에 다시 대화할 수 있어요`
  }

  return (
      <div className="flex min-h-screen flex-col bg-gray-100">
        <div className="sticky top-0 z-10 border-b border-gray-200 bg-white">
          <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
            <button
                onClick={onBack}
                className="text-lg text-gray-500 hover:text-gray-700"
                aria-label="DM 목록으로"
            >
              ←
            </button>

            <button
                onClick={() => partner.characterId && onAvatarClick(partner.characterId)}
                disabled={!partner.characterId}
                className="flex min-w-0 items-center gap-2 disabled:cursor-default"
            >
              {partner.profileImageUrl ? (
                  <img
                      src={partner.profileImageUrl}
                      alt={partner.name}
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                  />
              ) : (
                  <div className="h-9 w-9 shrink-0 rounded-full bg-gray-200"/>
              )}
              <span className="truncate text-sm font-semibold text-gray-800">
              {partner.name}
            </span>
            </button>

            {conversationId && (
                <button
                    onClick={handleLeave}
                    disabled={isLeaving}
                    className="ml-auto shrink-0 text-xs text-gray-400 hover:text-red-500 disabled:opacity-50"
                >
                  {isLeaving ? '나가는 중...' : '나가기'}
                </button>
            )}
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl flex-1 px-4 py-4">
          {hasMoreOlder && (
              <button
                  onClick={handleLoadOlder}
                  disabled={isLoadingOlder}
                  className="mb-3 w-full rounded-lg py-2 text-sm text-gray-500 hover:bg-gray-200 disabled:opacity-50"
              >
                {isLoadingOlder ? '불러오는 중...' : '이전 메시지 더보기'}
              </button>
          )}

          {messages.length === 0 && (
              <p className="py-10 text-center text-sm text-gray-400">
                {partner.name}님에게 첫 메시지를 보내보세요.
              </p>
          )}

          <div className="flex flex-col gap-2">
            {messages.map((m) => (
                <div
                    key={m.messageId}
                    className={`flex items-end gap-1.5 ${
                        m.mine ? 'flex-row-reverse' : 'flex-row'
                    }`}
                >
                  <div
                      className={`max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${
                          m.mine
                              ? 'rounded-br-md bg-blue-500 text-white'
                              : 'rounded-bl-md bg-white text-gray-800 shadow-sm'
                      }`}
                  >
                    {m.quote && (
                        <div
                            className={`mb-1.5 border-b pb-1.5 text-xs ${
                                m.mine
                                    ? 'border-white/30 text-blue-100'
                                    : 'border-gray-200 text-gray-500'
                            }`}
                        >
                          <p className="font-semibold">{m.quote.authorName}에게 답장</p>
                          <p className="line-clamp-2">{m.quote.content}</p>
                        </div>
                    )}
                    {m.content}
                  </div>
                  <div
                      className={`flex shrink-0 flex-col text-[11px] leading-tight text-gray-400 ${
                          m.mine ? 'items-end' : 'items-start'
                      }`}
                  >
                    {m.mine && m.messageId <= partnerLastReadId && (
                        <span className="text-blue-500">읽음</span>
                    )}
                    <span>{formatClock(m.createdAt)}</span>
                  </div>
                </div>
            ))}
          </div>
        </div>

        <div className="sticky bottom-0 border-t border-gray-200 bg-white">
          {hasUnseenBelow && (
              <button
                  type="button"
                  onClick={() => {
                    setHasUnseenBelow(false)
                    scrollToBottom(true)
                  }}
                  className="absolute -top-12 left-1/2 -translate-x-1/2 rounded-full bg-blue-500 px-4 py-2 text-sm text-white shadow-lg hover:bg-blue-600"
              >
                ↓ 상대가 메시지를 보냈습니다
              </button>
          )}
          <div className="mx-auto max-w-xl px-4 py-3">
            {partner.left ? (
                <p className="py-1 text-center text-sm text-gray-500">
                  상대방이 나갔습니다. 더 이상 메시지를 보낼 수 없어요.
                </p>
            ) : (
                <>
                  {isAway && (
                      <p className="mb-2 rounded-lg bg-gray-100 px-3 py-2 text-center text-xs text-gray-500">
                        {awayMessage}
                      </p>
                  )}
                  {quote && (
                      <div className="mb-2 flex items-start justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-blue-500">
                            {quote.authorName}에게 답장
                          </p>
                          <p className="truncate text-sm text-gray-700">{quote.content}</p>
                        </div>
                        <button
                            type="button"
                            onClick={clearQuote}
                            aria-label="인용 취소"
                            className="shrink-0 text-gray-400 hover:text-gray-600"
                        >
                          ✕
                        </button>
                      </div>
                  )}
                  <div className="flex items-end gap-2">
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    maxLength={MAX_LENGTH}
                    rows={1}
                    disabled={isAway}
                    placeholder={isAway ? '지금은 메시지를 보낼 수 없어요' : '메시지를 입력하세요'}
                    className="field-sizing-content max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-base outline-none focus:border-blue-500 disabled:bg-gray-100 disabled:text-gray-400"
                />
                    <button
                        onClick={handleSend}
                        disabled={isSending || isAway || !input.trim()}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-blue-500 px-4 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                    >
                      {isSending && (
                          <span
                              className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"/>
                      )}
                      보내기
                    </button>
                  </div>
                </>
            )}

            {!partner.left && input.length > 900 && (
                <p className="mt-1 text-right text-xs text-gray-400">
                  {input.length} / {MAX_LENGTH}
                </p>
            )}
          </div>
        </div>
      </div>
  )
}

// 방이 바뀌면 화면 상태를 새로 시작하도록 key를 준다
function DmRoomPage(props) {
  const {conversationId, avatarId} = useParams()

  return (
      <DmRoom
          key={conversationId ?? `new-${avatarId}`}
          conversationId={conversationId}
          avatarId={avatarId}
          {...props}
      />
  )
}

export default DmRoomPage