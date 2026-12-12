import {useState, useEffect} from 'react'
import {authFetch, BASE_URL} from '../utils/api'
import {fetchConversations} from '../utils/dmApi'
import {formatRelativeTime} from '../utils/dmFormat'
import FloatingActionMenu from '../components/FloatingActionMenu'

function DmListPage({
  onClose, onAvatarClick, onDmRoomClick, onLoginClick,
  onCreateAvatarClick, onCreateWorldClick, onCreatePostClick, onWorldListClick
}) {
  const [conversations, setConversations] = useState(null) // null = 불러오는 중
  const [activeAvatar, setActiveAvatar] = useState(null)

  const isLoggedIn = !!localStorage.getItem('accessToken')

  useEffect(() => {
    if (!isLoggedIn) {
      alert('로그인 또는 회원가입이 필요합니다.')
      onLoginClick()
      return
    }

    authFetch(`${BASE_URL}/api/users/me/active-avatar`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => setActiveAvatar(data))
    .catch((err) => console.error(err))
  }, [])

  useEffect(() => {
    if (!isLoggedIn) {
      return
    }

    let cancelled = false

    const load = () => {
      fetchConversations()
      .then((data) => {
        if (!cancelled) {
          setConversations(data)
        }
      })
      .catch((err) => {
        console.error(err)
        if (!cancelled) {
          setConversations((prev) => prev ?? [])
        }
      })
    }

    load()
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        load()
      }
    }, 20000)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  const handleBack = () => {
    if (activeAvatar) {
      onAvatarClick(activeAvatar.avatarId)
    } else {
      onClose()
    }
  }

  if (!isLoggedIn) {
    return null
  }

  return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-xl px-4 py-6">
          <button
              onClick={handleBack}
              className="mb-4 text-sm text-gray-500 hover:text-gray-700"
          >
            ← 프로필로 돌아가기
          </button>

          <div className="mb-3 px-1">
            <h1 className="text-xl font-bold text-gray-800">DM</h1>
            {activeAvatar && (
                <p className="text-sm text-gray-400">
                  {activeAvatar.name}의 대화
                </p>
            )}
          </div>

          {conversations === null && (
              <p className="py-8 text-center text-sm text-gray-400">불러오는 중...</p>
          )}

          {conversations !== null && conversations.length === 0 && (
              <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
                <p className="text-sm text-gray-500">아직 대화가 없어요.</p>
                <p className="mt-1 text-xs text-gray-400">
                  다른 캐릭터의 프로필에서 DM을 보내보세요.
                </p>
              </div>
          )}

          {conversations !== null && conversations.length > 0 && (
              <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white shadow-sm">
                {conversations.map((c) => (
                    <button
                        key={c.conversationId}
                        onClick={() => onDmRoomClick(c.conversationId)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
                    >
                      {c.partnerProfileImageUrl ? (
                          <img
                              src={c.partnerProfileImageUrl}
                              alt={c.partnerName}
                              className="h-12 w-12 shrink-0 rounded-full object-cover"
                          />
                      ) : (
                          <div className="h-12 w-12 shrink-0 rounded-full bg-gray-200"/>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-gray-800">
                          {c.partnerName}
                        </span>
                            {c.partnerLeft && (
                                <span
                                    className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500">
                              나감
                            </span>
                            )}
                          </div>
                          <span className="shrink-0 text-xs text-gray-400">
                        {formatRelativeTime(c.lastMessageAt)}
                      </span>
                        </div>

                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p
                              className={`truncate text-sm ${
                                  c.unreadCount > 0
                                      ? 'font-medium text-gray-800'
                                      : 'text-gray-500'
                              }`}
                          >
                            {c.lastMessage
                                ? `${c.lastMessageMine ? '나: ' : ''}${c.lastMessage}`
                                : ''}
                          </p>
                          {c.unreadCount > 0 && (
                              <span
                                  className="min-w-5 shrink-0 rounded-full bg-blue-500 px-1.5 py-0.5 text-center text-xs font-semibold text-white">
                            {c.unreadCount > 99 ? '99+' : c.unreadCount}
                          </span>
                          )}
                        </div>
                      </div>
                    </button>
                ))}
              </div>
          )}

          <div className="sticky bottom-16 flex justify-end pr-2">
            <FloatingActionMenu
                onCreateAvatarClick={onCreateAvatarClick}
                onCreateWorldClick={onCreateWorldClick}
                onCreatePostClick={onCreatePostClick}
                onWorldListClick={onWorldListClick}
                onAvatarClick={onAvatarClick}
            />
          </div>
        </div>
      </div>
  )
}

export default DmListPage