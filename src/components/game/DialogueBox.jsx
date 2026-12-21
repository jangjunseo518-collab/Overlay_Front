import {useEffect, useState} from 'react'
import {formatDialogue} from '../../utils/formatDialogue'

// 글상자. 이름표는 말하는 사람이 왼쪽이면 왼쪽, 오른쪽이면 오른쪽에 붙는다.
// 대사가 있으면 한 글자씩 나오고, 누르면 끝까지 보여 준 뒤 다음 대사로 넘어간다.
// 대사를 다 보여 준 뒤에는 선택지가 나온다. footer 가 있으면 선택지 대신 footer 를 보여 준다(대화 입력줄).
export default function DialogueBox({beat, choices, footer, onAdvance, hasMore}) {
  const text = beat ? formatDialogue(beat.text) : ''
  // 대사가 바뀌면 부모가 key 를 바꿔 이 상자를 새로 만들므로, 처음 값만 정하면 된다
  const reduce = typeof window !== 'undefined' && window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [shown, setShown] = useState(reduce ? text.length : 0)
  const done = shown >= text.length

  useEffect(() => {
    if (!text || reduce) return undefined
    const id = setInterval(() => {
      setShown((n) => {
        if (n + 1 >= text.length) clearInterval(id)
        return n + 1
      })
    }, 30)
    return () => clearInterval(id)
  }, [text, reduce])

  const handleClick = () => {
    if (!beat) return
    if (!done) {
      setShown(text.length)
      return
    }
    if (hasMore) onAdvance()
  }

  const nameSide = beat && beat.side === 'right' ? 'right-[3cqw]' : 'left-[3cqw]'
  const showChoices = !beat || (done && !hasMore)

  return (
      <div className="absolute inset-x-0 bottom-0 px-[2cqw] pb-[2cqw]">
        <div
            onClick={handleClick}
            className="relative rounded-[1.2cqw] border border-white/25 bg-black/70 px-[3cqw] pb-[2cqw] pt-[2.4cqw] backdrop-blur-sm"
            style={{minHeight: '17cqw', cursor: beat && !showChoices ? 'pointer' : 'default'}}
        >
          {beat && beat.speaker && (
              <div
                  className={`absolute -top-[2.4cqw] ${nameSide} rounded-[0.8cqw] bg-amber-500 px-[2cqw] py-[0.5cqw] text-[2.2cqw] font-bold text-black`}
              >
                {beat.speaker}
              </div>
          )}

          {beat && (
              <p
                  className="whitespace-pre-wrap text-[2.4cqw] leading-[1.6]"
                  style={{wordBreak: 'keep-all'}}
              >
                {text.slice(0, shown)}
                {done && hasMore && <span className="game-blink ml-[0.6cqw]">▼</span>}
              </p>
          )}

          {showChoices && footer && (
              <div className={beat ? 'mt-[1.6cqw]' : ''} onClick={(e) => e.stopPropagation()}>
                {footer}
              </div>
          )}

          {showChoices && !footer && (
              <div
                  className={`flex flex-wrap gap-[1.2cqw] ${beat ? 'mt-[1.6cqw]' : ''}`}
                  onClick={(e) => e.stopPropagation()}
              >
                {choices.map((choice) => (
                    <button
                        key={choice.key}
                        type="button"
                        disabled={choice.disabled}
                        onClick={choice.onSelect}
                        className="rounded-[0.8cqw] border border-white/40 bg-white/10 px-[2.2cqw] py-[1cqw] text-left text-[2.2cqw] hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white/10"
                    >
                      {choice.label}
                      {choice.hint && (
                          <span className="ml-[1cqw] text-[1.8cqw] text-white/60">{choice.hint}</span>
                      )}
                    </button>
                ))}
              </div>
          )}
        </div>
      </div>
  )
}