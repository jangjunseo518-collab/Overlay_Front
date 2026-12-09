import {authFetch, BASE_URL} from './api'

// 내 캐릭터(avatarId)와 봇(botAvatarId)의 호감도 단계. { level, progress }
export async function fetchAffinity(avatarId, botAvatarId) {
  const response = await authFetch(
      `${BASE_URL}/api/avatars/${avatarId}/affinity/${botAvatarId}`,
      {}
  )

  if (!response.ok) {
    throw new Error('호감도를 불러오지 못했습니다.')
  }
  return response.json()
}