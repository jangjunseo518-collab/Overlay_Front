import { authFetch, BASE_URL } from './api'

// 서버 에러를 status/message와 함께 던져서, 화면에서 409(상대가 나감), 403/404(방 접근 불가)처럼 상태별로 처리할 수 있게 한다.
export class DmApiError extends Error {
  constructor(status, message, code) {
    super(message)
    this.name = 'DmApiError'
    this.status = status
    this.code = code
  }
}

async function request(path, options = {}) {
  const response = await authFetch(`${BASE_URL}/api/dm${path}`, options)

  if (!response.ok) {
    let message = '오류가 발생했습니다.'
    let code
    try {
      const data = await response.json()
      message = data.message || message
      code = data.code    } catch {
      // 본문이 JSON이 아니면 기본 메시지를 쓴다
    }
    throw new DmApiError(response.status, message, code)
  }

  if (response.status === 204) return null
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

function jsonBody(body) {
  return {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

function queryString(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined) search.append(key, value)
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

// 내 현재 캐릭터의 DM 목록 (최근 대화 순)
export function fetchConversations() {
  return request('/conversations')
}

export function fetchMessages(conversationId, {afterId, beforeId, size = 30, markRead} = {}) {
  return request(
      `/conversations/${conversationId}/messages${queryString({afterId, beforeId, size, markRead})}`
  )
}

// 내 현재 캐릭터가 받은 안 읽은 메시지 총합 (숫자)
export async function fetchUnreadCount() {
  const data = await request('/unread-count')
  return data.unreadCount
}

// 상대 캐릭터와 이미 만든 방이 있으면 방 ID, 없으면 null
export async function findConversationWith(avatarId) {
  const data = await request(`/with/${avatarId}`)
  return data.conversationId
}

// 처음 대화를 걸 때 (방이 없으면 만들어진다)
// quote는 댓글에서 이어가기면 {commentId}, 피드에서 이어가기면 {postId}, 없으면 null
export function sendToAvatar(targetCharacterId, content, quote = null) {
  return request('/messages', {
    method: 'POST',
    ...jsonBody({
      targetCharacterId,
      content,
      quoteCommentId: quote?.commentId ?? null,
      quotePostId: quote?.postId ?? null,
    }),
  })
}

// 이미 있는 방에 보낼 때
export function sendToConversation(conversationId, content, quote = null) {
  return request(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    ...jsonBody({
      content,
      quoteCommentId: quote?.commentId ?? null,
      quotePostId: quote?.postId ?? null,
    }),
  })
}

// 방 나가기
export function leaveConversation(conversationId) {
  return request(`/conversations/${conversationId}`, { method: 'DELETE' })
}