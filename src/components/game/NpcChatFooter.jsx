import {useState} from 'react'
import {shouldSubmitOnEnter} from '../../utils/enterSubmit'

export const MAX_CHAT_LENGTH = 200

// NPC 에게 말을 거는 입력줄. 글상자(DialogueBox)의 선택지 자리에 들어간다.
// onSend 는 성공하면 true 를 돌려주는 함수이고, 성공했을 때만 입력칸을 비운다.
export default function NpcChatFooter({status, lastSent, sending, busy, error, onSend, onClose}) {
  const [text, setText] = useState('')

  const submit = async () => {
    const message = text.trim()
    if (!message || sending) return
    const ok = await onSend(message)
    if (ok) setText('')
  }

  // 바쁘다는 말을 들은 뒤에는 대화를 끝내는 것밖에 할 수 없다
  if (busy) {
    return (
        <div className="flex justify-end">
          <button
              type="button"
              onClick={onClose}
              className="rounded-[0.8cqw] border border-white/40 bg-white/10 px-[2.2cqw] py-[1cqw] text-[2.2cqw] hover:bg-white/25"
          >
            대화 끝내기
          </button>
        </div>
    )
  }

  return (
      <div>
        {lastSent && (
            <p className="mb-[1cqw] text-[1.9cqw] text-white/60">나: {lastSent}</p>
        )}
        <div className="flex items-center gap-[1.2cqw]">
          <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (shouldSubmitOnEnter(e)) {
                  e.preventDefault()
                  submit()
                }
              }}
              maxLength={MAX_CHAT_LENGTH}
              disabled={sending}
              placeholder="할 말을 적어 보세요"
              // 폰에서 글자가 16px 보다 작으면 입력칸을 누를 때 화면이 확대되므로 최소 16px 로 한다
              style={{fontSize: 'max(16px, 2.2cqw)'}}
              className="min-w-0 flex-1 rounded-[0.8cqw] border border-white/40 bg-black/40 px-[1.6cqw] py-[1cqw] text-white placeholder-white/40 outline-none focus:border-amber-400 disabled:opacity-50"
          />
          <button
              type="button"
              onClick={submit}
              disabled={sending || !text.trim()}
              className="rounded-[0.8cqw] bg-amber-500 px-[2.2cqw] py-[1cqw] text-[2.2cqw] font-bold text-black hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            보내기
          </button>
          <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="rounded-[0.8cqw] border border-white/40 bg-white/10 px-[2.2cqw] py-[1cqw] text-[2.2cqw] hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            그만하기
          </button>
        </div>
        <p className="mt-[0.8cqw] text-[1.8cqw] text-white/60">
          {sending
              ? <span className="game-blink">답을 기다리는 중...</span>
              : `남은 대화 ${status.remaining}/${status.limit}`}
          {error && <span className="ml-[1.5cqw] text-red-300">{error}</span>}
        </p>
      </div>
  )
}