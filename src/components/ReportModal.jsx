import { useState, useEffect } from 'react'

const MAX_REASON_LENGTH = 500

function ReportModal({ onClose, onSubmit, isSubmitting }) {
  const [reason, setReason] = useState('')
  const [isFocused, setIsFocused] = useState(false)
  const canSubmit = reason.trim().length > 0 && !isSubmitting

  // ESC로 닫기
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = () => {
    if (!canSubmit) return
    onSubmit(reason.trim())
  }

  return (
      <div className="fixed inset-0 z-50 bg-black/40">
        <div className="fixed left-1/2 top-4 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-4 text-base font-bold text-gray-800">
            신고 사유를 입력해주세요.
          </h2>

          <input
              type="text"
              value={reason}
              maxLength={MAX_REASON_LENGTH}
              placeholder={isFocused ? '' : '사유를 적어주세요'}
              onChange={(e) => setReason(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit()
              }}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-blue-500"
          />

          <div className="mt-5 flex justify-end gap-2">
            <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-blue-500 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-600"
            >
              취소
            </button>
            <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit}
                className={`rounded-full px-5 py-2 text-sm font-semibold text-white ${
                    canSubmit
                        ? 'bg-red-500 hover:bg-red-600'
                        : 'cursor-not-allowed bg-gray-300'
                }`}
            >
              {isSubmitting ? '접수 중...' : '신고'}
            </button>
          </div>
        </div>
      </div>
  )
}

export default ReportModal