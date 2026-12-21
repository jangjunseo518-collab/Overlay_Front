import {authFetch, BASE_URL} from './api'

async function toError(response, fallback) {
  let message = fallback
  let code = null
  try {
    const data = await response.json()
    message = data.message || fallback
    code = data.code || null
  } catch {
    // 본문이 없으면 기본 문구를 쓴다
  }
  const error = new Error(message)
  error.code = code
  return error
}

// 세계관 프로필 카드용: 게임이 있으면 { available, zoneCode, zoneName }, 없으면 null
export async function fetchGameAvailability(worldId) {
  try {
    const response = await fetch(`${BASE_URL}/api/game/worlds/${worldId}`)
    if (!response.ok) return null
    const data = await response.json()
    return data.available ? data : null
  } catch {
    return null
  }
}

export async function fetchActiveAvatar() {
  const response = await authFetch(`${BASE_URL}/api/users/me/active-avatar`)
  if (!response.ok) return null
  return response.json()
}

export async function fetchScene(avatarId, zoneCode) {
  const response = await authFetch(
      `${BASE_URL}/api/game/avatars/${avatarId}/zones/${encodeURIComponent(zoneCode)}/scene`)
  if (!response.ok) {
    throw await toError(response, '장면을 불러오지 못했습니다.')
  }
  return response.json()
}

export async function moveTo(avatarId, zoneCode, toPlace) {
  const response = await authFetch(
      `${BASE_URL}/api/game/avatars/${avatarId}/zones/${encodeURIComponent(zoneCode)}/move`,
      {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({toPlace}),
      })
  if (!response.ok) {
    throw await toError(response, '이동하지 못했습니다.')
  }
  return response.json()
}

// imageKey 로 그림 주소를 만든다. 그림은 public/game-assets 아래에 둔다
// 예: "astel/plaza" -> /game-assets/astel/plaza.webp
export function gameAssetUrl(imageKey) {
  return imageKey ? `/game-assets/${imageKey}.webp` : null
}