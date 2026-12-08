import {useEffect, useState} from 'react'
import {fetchUnreadCount} from './dmApi'

const INTERVAL_MS = 10000

// 로그인한 활성 캐릭터의 DM 안읽음 개수 (enabled가 false면 조회하지 않는다)
export function useDmUnreadCount(enabled) {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!enabled) {
      return
    }

    let cancelled = false

    const load = async () => {
      try {
        const count = await fetchUnreadCount()
        if (!cancelled) {
          setUnreadCount(count)
        }
      } catch (error) {
        console.error(error)
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        load()
      }
    }

    load()
    const timerId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        load()
      }
    }, INTERVAL_MS)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      cancelled = true
      clearInterval(timerId)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [enabled])

  return enabled ? unreadCount : 0
}