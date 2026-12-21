import {authFetch, BASE_URL} from './api'

// 서버가 돌려준 오류(code, message)를 Error 로 만든다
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

// 세계관 프로필 카드용: 이 SNS 세계관에 게임이 있으면 { available, zoneCode, zoneName }, 없으면 null
// 게임 기능이 꺼져 있는 서버는 404 를 주므로 그때도 null 이다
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

// 지금 쓰고 있는 캐릭터. 없으면 null
export async function fetchActiveAvatar() {
  const response = await authFetch(`${BASE_URL}/api/users/me/active-avatar`)
  if (!response.ok) return null
  return response.json()
}

// 지금 장소의 모습 (장소, 시간, 날씨, NPC, 갈 수 있는 곳, 내 레벨과 AP)
export async function fetchScene(avatarId, zoneCode) {
  const response = await authFetch(
      `${BASE_URL}/api/game/avatars/${avatarId}/zones/${encodeURIComponent(zoneCode)}/scene`)
  if (!response.ok) {
    throw await toError(response, '장면을 불러오지 못했습니다.')
  }
  return response.json()
}

// 다른 장소로 이동하고, 도착한 장소의 새 장면을 돌려받는다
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

function chatUrl(avatarId, zoneCode, npcCode) {
  return `${BASE_URL}/api/game/avatars/${avatarId}/zones/${encodeURIComponent(zoneCode)}`
      + `/npcs/${encodeURIComponent(npcCode)}/chat`
}

// NPC 와의 대화창 상태: { npcCode, npcName, status: {remaining, limit, resetsAt}, history: [{role, text}] }
export async function fetchNpcChat(avatarId, zoneCode, npcCode) {
  const response = await authFetch(chatUrl(avatarId, zoneCode, npcCode))
  if (!response.ok) {
    throw await toError(response, '대화를 불러오지 못했습니다.')
  }
  return response.json()
}

// NPC 에게 말하기: { result: 'REPLY' | 'BUSY', reply, farewell, status }
export async function sendNpcChat(avatarId, zoneCode, npcCode, message) {
  const response = await authFetch(chatUrl(avatarId, zoneCode, npcCode), {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({message}),
  })
  if (!response.ok) {
    throw await toError(response, '말을 전하지 못했습니다.')
  }
  return response.json()
}

// 장소와 NPC 의 imageKey 로 그림 주소를 만든다. 그림은 public/game-assets 아래에 둔다
// 예: imageKey "astel/plaza" -> /game-assets/astel/plaza.webp (없으면 화면이 대신 색으로 채운다)
export function gameAssetUrl(imageKey) {
  return imageKey ? `/game-assets/${imageKey}.webp` : null
}