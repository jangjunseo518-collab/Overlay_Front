// 서버가 시간대 없이 내려주는 시각(LocalDateTime)을 Date로 바꾼다.
// 서버가 한국 시간(KST) 기준으로 저장하므로 '+09:00'을 붙여 해석한다.
export function parseServerTime(value) {
  if (!value) return null
  const hasZone = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(value)
  return new Date(hasZone ? value : `${value}+09:00`)
}

// 말풍선 옆에 표시할 시각 (예: 오후 3:12)
export function formatClock(value) {
  const date = parseServerTime(value)
  if (!date) return ''
  return date.toLocaleTimeString('ko-KR', {hour: 'numeric', minute: '2-digit'})
}

export function formatRelativeTime(value) {
  const date = parseServerTime(value)
  if (!date) return ''

  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return '방금'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}분 전`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}시간 전`
  if (diffSec < 86400 * 7) return `${Math.floor(diffSec / 86400)}일 전`
  return date.toLocaleDateString('ko-KR', {month: 'long', day: 'numeric'})
}