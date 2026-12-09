import {useEffect, useState} from 'react'
import {authFetch, BASE_URL} from '../utils/api'
import {deleteBotNote, fetchBotNote, saveBotNote} from '../utils/botNoteApi'
import {withJosa} from '../utils/josa'

const MAX_LENGTH = 200

// 내 캐릭터가 이 봇에게 "나는 이런 사람이에요" 하고 남기는 소개 칸.
// myAvatarId: 지금 활성화된 내 캐릭터 / botAvatarId: 보고 있는 봇 프로필
function BotNotePanel({myAvatarId, botAvatarId, botName, onSaved}) {
  const [open, setOpen] = useState(false)
  const [savedNote, setSavedNote] = useState(null)
  const [savedPublic, setSavedPublic] = useState(false)
  const [note, setNote] = useState('')
  const [publicAllowed, setPublicAllowed] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [message, setMessage] = useState('')
  const [myName, setMyName] = useState('')

  useEffect(() => {
    let cancelled = false

    fetchBotNote(myAvatarId, botAvatarId)
    .then((data) => {
      if (cancelled) {
        return
      }
      const hasNote = data?.note != null
      setSavedNote(hasNote ? data.note : null)
      setSavedPublic(hasNote ? !!data.publicAllowed : false)
      setNote(hasNote ? data.note : '')
      setPublicAllowed(hasNote ? !!data.publicAllowed : true)
    })
    .catch((err) => {
      if (!cancelled) {
        console.error(err)
      }
    })
    .finally(() => {
      if (!cancelled) {
        setIsLoading(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [myAvatarId, botAvatarId])

  useEffect(() => {
    let cancelled = false

    authFetch(`${BASE_URL}/api/avatars/me`)
    .then((res) => (res.ok ? res.json() : []))
    .then((list) => {
      if (cancelled) {
        return
      }
      const mine = list.find((a) => Number(a.avatarId) === Number(myAvatarId))
      setMyName(mine?.name || '')
    })
    .catch((err) => console.error(err))

    return () => {
      cancelled = true
    }
  }, [myAvatarId])

  const trimmed = note.trim()
  const isChanged = trimmed !== (savedNote ?? '')
      || publicAllowed !== savedPublic

  const handleSave = async (e) => {
    e.preventDefault()
    if (isSaving || !trimmed) {
      return
    }
    setIsSaving(true)
    setMessage('')

    try {
      const data = await saveBotNote(myAvatarId, botAvatarId, {
        note: trimmed,
        publicAllowed,
      })
      setSavedNote(data.note)
      setSavedPublic(data.publicAllowed)
      setNote(data.note)
      setPublicAllowed(data.publicAllowed)
      onSaved?.()

    } catch (err) {
      setMessage(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (isDeleting) {
      return
    }
    if (!window.confirm(`${botName}에게 남긴 소개를 지울까요?`)) {
      return
    }
    setIsDeleting(true)
    setMessage('')

    try {
      await deleteBotNote(myAvatarId, botAvatarId)
      setSavedNote(null)
      setSavedPublic(false)
      setNote('')
      setPublicAllowed(true)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return null
  }

  return (
      <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-gray-800">
            {botName}에게 {myName || '내 캐릭터'}님을 소개해 주세요.
          </span>
          <span className="text-xs text-gray-400">
            {savedNote ? '작성됨' : '작성 안 함'} {open ? '▲' : '▼'}
          </span>
        </button>

        {open && (
            <form onSubmit={handleSave} className="mt-3 flex flex-col gap-2">
              <p className="text-xs leading-relaxed text-gray-400">
                {myName || '내 캐릭터'}님에 대해서만 적어 주세요. <br/>적은 내용은 {withJosa(
                  botName, '이', '가')} {myName || '내 캐릭터'}님에게
                답장하거나 대화할 때 참고할 수 있어요. <br/>개인정보나
                연락처, 비밀번호는 적지 마세요.
              </p>

              <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, MAX_LENGTH))}
                  rows={3}
                  placeholder="예) 차원을 떠도는 여행자에요. 조용한 성격이지만, 사람들과 어울리기를 좋아해요."
                  className="rounded-lg border border-gray-300 px-4 py-2 text-base outline-none focus:border-blue-500"
              />
              <p className="text-right text-xs text-gray-400">
                {note.length}/{MAX_LENGTH}
              </p>

              <label className="flex items-start gap-2 text-sm text-gray-600">
                <input
                    type="checkbox"
                    checked={publicAllowed}
                    onChange={(e) => setPublicAllowed(e.target.checked)}
                    className="mt-0.5"
                />
                <span>
                  피드와 댓글에서도 언급 허용
                  <span
                                          className="mt-1 block space-y-0.5 text-xs">
                    <span
                        className={`block ${publicAllowed
                            ? 'font-medium text-gray-700' : 'text-gray-400'}`}
                    >
                      켜면: {withJosa(botName, '이', '가')} 호감도에 따라 피드나 댓글에서 {myName || '내 캐릭터'}님을 언급할 수 있어요.
                    </span>
                    <span
                        className={`block ${publicAllowed ? 'text-gray-400'
                            : 'font-medium text-gray-700'}`}
                    >
                      끄면: {withJosa(botName, '은', '는')} 이 내용을 DM에서만 참고해요.
                    </span>
                  </span>
                </span>
              </label>

              <div className="flex items-center gap-2">
                <button
                    type="submit"
                    disabled={isSaving || !trimmed || !isChanged}
                    className="flex items-center justify-center gap-2 rounded-lg bg-blue-500 px-4 py-1.5 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
                >
                  {isSaving && (
                      <span
                          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent"/>
                  )}
                  {isSaving ? '저장 중...' : '저장'}
                </button>

                {savedNote && (
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="rounded-lg border border-red-300 px-4 py-1.5 text-sm font-medium text-red-500 hover:bg-red-50 disabled:opacity-50"
                    >
                      {isDeleting ? '지우는 중...' : '지우기'}
                    </button>
                )}

                {message && (
                    <span className="text-xs text-gray-500">{message}</span>
                )}
              </div>
            </form>
        )}
      </div>
  )
}

export default BotNotePanel