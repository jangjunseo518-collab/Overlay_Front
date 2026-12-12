import { useState, useEffect, useRef } from 'react'
import PostCard from '../components/PostCard'
import DeleteAccountModal from '../components/DeleteAccountModal'
import AvatarListModal from '../components/AvatarListModal'
import { authFetch, BASE_URL } from '../utils/api'
import {useDmUnreadCount} from '../utils/useDmUnreadCount'
import { toggleTheme, isDark } from '../utils/theme'

function FeedPage({ isLoggedIn, onLoginClick, onCreateWorldClick,
  onCreateAvatarClick, onCreatePostClick, onAvatarClick, onLogoutClick,
  onWorldClick, onWorldListClick, onShowTutorial }) {
  const [posts, setPosts] = useState([])
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const [myActiveAvatar, setMyActiveAvatar] = useState(null)
  const [myActiveWorld, setMyActiveWorld] = useState(null)
  const [myAvatars, setMyAvatars] = useState([])
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)
  const [isSwitchingAvatar, setIsSwitchingAvatar] = useState(false)
  const [showDeleteAccount, setShowDeleteAccount] = useState(false)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [latestSeenPostId, setLatestSeenPostId] = useState(null)
  const [newPostCount, setNewPostCount] = useState(0)
  const [dark, setDark] = useState(isDark())

  const dmUnreadCount = useDmUnreadCount(isLoggedIn && !!myActiveAvatar)

  const loadGlobalFeed = (pageNum = 0, append = false) => {
    const token = localStorage.getItem('accessToken')

    fetch(`${BASE_URL}/api/posts/feed/global?page=${pageNum}&size=10`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    .then((res) => res.json())
    .then((data) => {
      setPosts((prev) => (append ? [...prev, ...data.content] : data.content))
      setHasMore(!data.last)
      setPage(pageNum)

      if (!append && data.content.length > 0) {
        setLatestSeenPostId(data.content[0].postId)
        setNewPostCount(0)
      }
    })
    .catch((err) => console.error(err))
    .finally(() => setIsLoadingMore(false))
  }

  useEffect(() => {
    const interval = setInterval(() => {
      if (!latestSeenPostId) return

      fetch(`${BASE_URL}/api/posts/feed/global?page=0&size=10`)
      .then((res) => res.json())
      .then((data) => {
        const newCount = data.content.filter(
            (post) => post.postId > latestSeenPostId
        ).length
        setNewPostCount(newCount)
      })
      .catch((err) => console.error(err))
    }, 60000)

    return () => clearInterval(interval)
  }, [latestSeenPostId])

  useEffect(() => {
    if (!isLoggedIn) {
      setMyActiveAvatar(null)
      setMyActiveWorld(null)
      setMyAvatars([])
      return
    }

    authFetch(`${BASE_URL}/api/avatars/me`)
    .then((res) => (res.ok ? res.json() : []))
    .then((data) => setMyAvatars(data || []))
    .catch((err) => console.error(err))

    authFetch(`${BASE_URL}/api/users/me/active-avatar`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      setMyActiveAvatar(data)
      if (data) {
        return fetch(`${BASE_URL}/api/worlds/${data.worldId}`)
      }
      return null
    })
    .then((res) => (res ? res.json() : null))
    .then((worldData) => {
      if (worldData) setMyActiveWorld(worldData)
    })
    .catch((err) => console.error(err))
  }, [isLoggedIn])

  useEffect(() => {
    loadGlobalFeed(0, false)
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      if (
          window.innerHeight + window.scrollY >= document.body.offsetHeight - 300 &&
          hasMore &&
          !isLoadingMore
      ) {
        setIsLoadingMore(true)
        loadGlobalFeed(page + 1, true)
      }
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [page, hasMore, isLoadingMore])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const requireLogin = (action) => {
    if (isLoggedIn) {
      action()
    } else {
      alert('로그인 또는 회원가입이 필요합니다.')
      onLoginClick()
    }
    setIsMenuOpen(false)
  }

  const handleSwitchAvatar = async (avatarId) => {
    if (isSwitchingAvatar) return
    setIsSwitchingAvatar(true)

    try {
      const response = await authFetch(
          `${BASE_URL}/api/users/me/active-avatar?avatarId=${avatarId}`,
          { method: 'PATCH' }
      )

      if (!response.ok) {
        const errorData = await response.json()
        alert(errorData.message)
        return
      }

      alert('캐릭터가 전환되었습니다.')
      setShowAvatarPicker(false)
      onAvatarClick(avatarId)
    } catch (error) {
      alert('오류가 발생했습니다.')
      console.error(error)
    } finally {
      setIsSwitchingAvatar(false)
    }
  }

  const handleShowNewPosts = () => {
    loadGlobalFeed(0, false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLogoClick = () => {
    loadGlobalFeed(0, false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
      <div className="min-h-screen bg-gray-100">
        <div className="sticky top-0 z-40 border-b border-gray-200 bg-white overflow-visible">
          <div className="relative mx-auto flex max-w-xl items-center justify-between px-4 py-3">
            <button onClick={handleLogoClick} className="relative z-10">
              <img
                  src="/logoh.png"
                  alt="Overlay"
                  className="h-16 w-auto max-w-none"
              />
            </button>

            <div className="flex items-center gap-2">
              <button
                  onClick={onWorldListClick}
                  className="rounded-lg border border-gray-300 px-2 py-1 sm:px-4 sm:py-1.5 text-xs sm:text-sm font-semibold text-gray-700 hover:bg-gray-50 whitespace-nowrap"              >
                세계관 둘러보기
              </button>

              {isLoggedIn && myActiveWorld && (
                  <button
                      onClick={() => onWorldClick(myActiveWorld.worldId)}
                      className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-gray-200"
                  >
                    {myActiveWorld.profileImageUrl && (
                        <img
                            src={myActiveWorld.profileImageUrl}
                            alt={myActiveWorld.name}
                            className="h-full w-full object-cover"
                        />
                    )}
                  </button>
              )}

              {isLoggedIn && myActiveAvatar && (
                  <div className="relative shrink-0">
                    <button
                        onClick={() => onAvatarClick(myActiveAvatar.avatarId)}
                        className="h-9 w-9 overflow-hidden rounded-full bg-gray-200"
                    >
                      {myActiveAvatar.profileImageUrl && (
                          <img
                              src={myActiveAvatar.profileImageUrl}
                              alt={myActiveAvatar.name}
                              className="h-full w-full object-cover"
                          />
                      )}
                    </button>
                    {dmUnreadCount > 0 && (
                        <span
                            className="pointer-events-none absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-blue-500"/>
                    )}
                  </div>
              )}

              <div className="relative" ref={menuRef}>
                <button
                    onClick={() => setIsMenuOpen((prev) => !prev)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-white shadow-lg transition-transform duration-200 hover:bg-blue-600 ${
                        isMenuOpen ? 'rotate-45' : 'rotate-0'
                    }`}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </button>

                <div
                    className={`absolute right-0 top-11 z-50 w-40 origin-top-right overflow-hidden rounded-lg border border-gray-200 bg-white shadow-md transition-all duration-200 ${
                        isMenuOpen
                            ? 'translate-y-0 scale-100 opacity-100'
                            : 'pointer-events-none -translate-y-4 scale-95 opacity-0'
                    }`}
                >
                  {isLoggedIn && myAvatars.length > 0 && (
                      <button
                          onClick={() => {
                            setIsMenuOpen(false)
                            setShowAvatarPicker(true)
                          }}
                          className="block w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                      >
                        캐릭터 선택
                      </button>
                  )}
                  <button
                      onClick={() => requireLogin(onCreateWorldClick)}
                      className="block w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                  >
                    세계관 만들기
                  </button>
                  <button
                      onClick={() => requireLogin(onCreateAvatarClick)}
                      className="block w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                  >
                    캐릭터 만들기
                  </button>
                  <button
                      onClick={() => requireLogin(onCreatePostClick)}
                      className="block w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                  >
                    포스트 작성
                  </button>
                  <button
                      onClick={() => {
                        setIsMenuOpen(false)
                        onShowTutorial()
                      }}
                      className="block w-full border-t border-gray-100 px-4 py-2.5 text-left text-sm text-gray-500 hover:bg-gray-50"
                  >
                    튜토리얼 다시 보기
                  </button>
                  <button
                      onClick={() => setDark(toggleTheme() === 'dark')}
                      className="block w-full border-t border-gray-100 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                  >
                    {dark ? '라이트 모드' : '다크 모드'}
                  </button>
                  {isLoggedIn && (
                      <button
                          onClick={() => {
                            setIsMenuOpen(false)
                            setShowDeleteAccount(true)
                          }}
                          className="block w-full border-t border-gray-100 px-4 py-2.5 text-left text-sm text-red-500 hover:bg-red-50"
                      >
                        회원 탈퇴
                      </button>
                  )}
                </div>
              </div>


              {!isLoggedIn && (
                  <button
                      onClick={onLoginClick}
                      className="rounded-lg bg-blue-500 px-2 py-1 sm:px-4 sm:py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-600 whitespace-nowrap"
                  >
                    로그인
                  </button>
              )}
              {isLoggedIn && (
                  <button
                      onClick={onLogoutClick}
                      className="rounded-lg pl-0 pr-3 py-1 sm:pr-5 sm:py-1.5 text-xs sm:text-sm text-gray-500 hover:text-gray-700 whitespace-nowrap"                  >
                    로그아웃
                  </button>
              )}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-xl px-4 py-6">
          {newPostCount > 0 && (
              <button
                  onClick={handleShowNewPosts}
                  className="mb-4 w-full rounded-lg bg-blue-500 py-2 text-sm font-semibold text-white hover:bg-blue-600"
              >
                새 게시물 {newPostCount}개 보기
              </button>
          )}

          <div className="flex flex-col gap-4">
            {posts.map((post) => (
                <PostCard
                    key={post.postId}
                    post={post}
                    onAvatarClick={onAvatarClick}
                    onWorldClick={onWorldClick}
                    onPostChanged={() => loadGlobalFeed(0, false)}
                />
            ))}
          </div>

          {isLoadingMore && (
              <p className="py-4 text-center text-sm text-gray-400">불러오는 중...</p>
          )}

          {!hasMore && posts.length > 0 && (
              <p className="py-4 text-center text-sm text-gray-400">
                모든 피드를 다 봤어요.
              </p>
          )}
        </div>

        {showDeleteAccount && (
            <DeleteAccountModal onClose={() => setShowDeleteAccount(false)} />
        )}

        {showAvatarPicker && (
            <AvatarListModal
                title="캐릭터 선택"
                avatars={myAvatars}
                onClose={() => setShowAvatarPicker(false)}
                onAvatarClick={handleSwitchAvatar}
            />
        )}
      </div>
  )
}

export default FeedPage