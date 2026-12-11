import { useState } from 'react'
import { authFetch, BASE_URL } from '../utils/api'
import { shouldSubmitOnEnter } from '../utils/enterSubmit'
import { useNavigate } from 'react-router-dom'
import { findConversationWith } from '../utils/dmApi'

// 답글을 깊이와 상관없이 한 줄로 펼친다 (작성 시각순)
function flattenReplies(replies) {
  const result = []
  const walk = (list) => {
    list.forEach((reply) => {
      result.push(reply)
      walk(reply.replies ?? [])
    })
  }
  walk(replies ?? [])
  return result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
}

function CommentItem({ comment, isReply, onReplySubmit, onCommentChanged, onAvatarClick }) {
  const [liked, setLiked] = useState(comment.liked)
  const [likeCount, setLikeCount] = useState(comment.likeCount)
  const [showReplies, setShowReplies] = useState(false)
  const [showReplyInput, setShowReplyInput] = useState(false)
  const [replyContent, setReplyContent] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(comment.content)

  const [isSubmittingReply, setIsSubmittingReply] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const navigate = useNavigate()
  const [isOpeningDm, setIsOpeningDm] = useState(false)

  const myUserId = localStorage.getItem('userId')
  const isMine = String(comment.userId) === myUserId
  const allReplies = isReply ? [] : flattenReplies(comment.replies)

  const handleToggleLike = async () => {
    const token = localStorage.getItem('accessToken')

    if (!token) {
      alert('로그인 또는 회원가입이 필요합니다.')
      return
    }

    try {
      const response = await authFetch(
          `${BASE_URL}/api/posts/comments/${comment.commentId}/like`,
          {
            method: 'POST',
          }
      )

      if (!response.ok) {
        const errorData = await response.json()
        alert(errorData.message)
        return
      }

      const data = await response.json()
      setLiked(data.liked)
      setLikeCount(data.likeCount)
    } catch (error) {
      alert('오류가 발생했습니다.')
      console.error(error)
    }
  }

  const handleUpdate = async () => {
    if (!editContent.trim() || isUpdating) return
    setIsUpdating(true)

    try {
      const response = await authFetch(
          `${BASE_URL}/api/posts/comments/${comment.commentId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: editContent }),
          }
      )

      if (!response.ok) {
        const errorData = await response.json()
        alert(errorData.message)
        return
      }

      setIsEditing(false)
      onCommentChanged()
    } catch (error) {
      alert('오류가 발생했습니다.')
      console.error(error)
    } finally {
      setIsUpdating(false)
    }
  }

  const handleReplySubmit = async () => {
    if (!replyContent.trim() || isSubmittingReply) return

    setIsSubmittingReply(true)
    try {
      await onReplySubmit(comment.commentId, replyContent)
      setReplyContent('')
      setShowReplyInput(false)
      setShowReplies(true)
    } finally {
      setIsSubmittingReply(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('이 댓글을 삭제하시겠습니까?')) return

    try {
      const response = await authFetch(
          `${BASE_URL}/api/posts/comments/${comment.commentId}`,
          {
            method: 'DELETE',
          }
      )

      if (!response.ok) {
        const errorData = await response.json()
        alert(errorData.message)
        return
      }

      onCommentChanged()
    } catch (error) {
      alert('오류가 발생했습니다.')
      console.error(error)
    }
  }

  // 이 댓글을 인용해서 DM으로 이어간다 (방이 있으면 그 방, 없으면 새 방)
  const handleContinueInDm = async () => {
    if (isOpeningDm || !comment.avatarId) return

    if (!localStorage.getItem('accessToken')) {
      alert('로그인 또는 회원가입이 필요합니다.')
      return
    }
    setIsOpeningDm(true)

    try {
      const quote = {
        commentId: comment.commentId,
        authorName: comment.avatarName,
        content: comment.content,
      }
      const conversationId = await findConversationWith(comment.avatarId)
      navigate(
          conversationId ? `/dm/${conversationId}` : `/dm/new/${comment.avatarId}`,
          { state: { quote } }
      )
    } catch (error) {
      alert(error.message || '오류가 발생했습니다.')
      console.error(error)
    } finally {
      setIsOpeningDm(false)
    }
  }

  return (
      <div className={isReply ? 'ml-10 mt-2' : 'mt-3'}>
        <div className="flex items-start gap-2">
          <div
              className="shrink-0 cursor-pointer"
              onClick={() => comment.avatarId && onAvatarClick?.(comment.avatarId)}
          >
            {comment.avatarProfileImageUrl ? (
                <img
                    src={comment.avatarProfileImageUrl}
                    alt={comment.avatarName}
                    className="h-7 w-7 rounded-full object-cover"
                />
            ) : (
                <div className="h-7 w-7 rounded-full bg-gray-200" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            {!isEditing && (
                <div className="text-sm">
                  <p
                      className="cursor-pointer font-semibold text-gray-800 hover:underline"
                      onClick={() => comment.avatarId && onAvatarClick?.(comment.avatarId)}
                  >
                    {comment.avatarName}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-gray-700">{comment.content}</p>
                </div>
            )}

            {isEditing && (
                <div className="flex flex-col gap-2">
      <textarea
          value={editContent}
          onChange={(e) => setEditContent(e.target.value)}
          rows={2}
          className="w-full resize-none rounded-lg border border-gray-300 px-3 py-1.5 text-base outline-none focus:border-blue-500"
      />
                  <div className="flex justify-end gap-2">
                    <button
                        onClick={handleUpdate}
                        disabled={isUpdating || !editContent.trim()}
                        className="rounded-lg bg-blue-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                    >
                      {isUpdating ? '저장 중...' : '저장'}
                    </button>
                    <button
                        onClick={() => {
                          setIsEditing(false)
                          setEditContent(comment.content)
                        }}
                        className="text-sm text-gray-400 hover:text-gray-600"
                    >
                      취소
                    </button>
                  </div>
                </div>
            )}

            {!isEditing && (
                <div className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                  <button
                      onClick={() => setShowReplyInput((prev) => !prev)}
                      className="hover:text-gray-600"
                  >
                    답글쓰기
                  </button>

                  {!isMine && (
                      <button
                          onClick={handleContinueInDm}
                          disabled={isOpeningDm}
                          className="hover:text-gray-600 disabled:opacity-50"
                      >
                        DM에서 이어가기
                      </button>
                  )}

                  {!isReply && allReplies.length > 0 && (
                      <button
                          onClick={() => setShowReplies((prev) => !prev)}
                          className="hover:text-gray-600"
                      >
                        {showReplies ? '답글 숨기기' : `답글보기(${allReplies.length})`}
                      </button>
                  )}

                  <button
                      onClick={handleToggleLike}
                      className="flex items-center gap-1 hover:text-gray-600"
                  >
                <span className={liked ? 'text-red-500' : 'text-gray-400'}>
                  {liked ? '♥' : '♡'}
                </span>
                    {likeCount > 0 && <span>{likeCount}</span>}
                  </button>

                  {isMine && (
                      <>
                        <button onClick={() => setIsEditing(true)} className="hover:text-gray-600">
                          수정
                        </button>
                        <button onClick={handleDelete} className="hover:text-red-500">
                          삭제
                        </button>
                      </>
                  )}
                </div>
            )}

            {showReplyInput && (
                <div className="mt-2 flex gap-2">
                  <textarea
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      onKeyDown={(e) => {
                        if (shouldSubmitOnEnter(e)) {
                          e.preventDefault()
                          handleReplySubmit()
                        }
                      }}
                      placeholder="답글 달기..."
                      rows={1}
                      className="flex-1 resize-none rounded-lg border border-gray-300 px-3 py-1.5 text-base outline-none focus:border-blue-500"
                  />
                  <button
                      onClick={handleReplySubmit}
                      disabled={isSubmittingReply || !replyContent.trim()}
                      className="flex items-center justify-center gap-1 rounded-lg bg-blue-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                  >
                    {isSubmittingReply && (
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    )}
                    게시
                  </button>
                </div>
            )}
          </div>
        </div>

        {!isReply && showReplies && (
            <div>
              {allReplies.map((reply) => (
                  <CommentItem
                      key={reply.commentId}
                      comment={reply}
                      isReply={true}
                      onReplySubmit={onReplySubmit}
                      onCommentChanged={onCommentChanged}
                      onAvatarClick={onAvatarClick}
                  />
              ))}
            </div>
        )}
      </div>
  )
}

export default CommentItem