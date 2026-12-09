import {authFetch, BASE_URL} from './api'

// 서버 에러 메시지를 그대로 화면에 보여줄 수 있게 Error로 던진다.
async function request(avatarId, botAvatarId, options = {}) {
  const response = await authFetch(
      `${BASE_URL}/api/avatars/${avatarId}/bot-notes/${botAvatarId}`,
      options
  )

  if (!response.ok) {
    let message = '오류가 발생했습니다.'
    try {
      const data = await response.json()
      message = data.message || message
    } catch {
      // 본문이 JSON이 아니면 기본 메시지를 쓴다
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return null
  }
  return response.json()
}

// 내 캐릭터(avatarId)가 봇(botAvatarId)에게 남긴 소개. 없으면 note가 null이다.
export function fetchBotNote(avatarId, botAvatarId) {
  return request(avatarId, botAvatarId)
}

export function saveBotNote(avatarId, botAvatarId, {note, publicAllowed}) {
  return request(avatarId, botAvatarId, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({note, publicAllowed}),
  })
}

export function deleteBotNote(avatarId, botAvatarId) {
  return request(avatarId, botAvatarId, {method: 'DELETE'})
}