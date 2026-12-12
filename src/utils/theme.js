const KEY = 'theme'

export function isDark() {
  return document.documentElement.classList.contains('dark')
}

// 다크/라이트를 바꾸고, 바뀐 값('dark' 또는 'light')을 돌려준다
export function toggleTheme() {
  const next = isDark() ? 'light' : 'dark'
  document.documentElement.classList.toggle('dark', next === 'dark')
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // 저장이 막힌 환경이면 이번 방문 동안만 적용된다
  }
  return next
}