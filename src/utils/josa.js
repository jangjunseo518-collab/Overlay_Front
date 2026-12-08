const HANGUL_START = 0xac00
const HANGUL_END = 0xd7a3

// 단어 뒤에 붙일 조사를 받침 유무로 고른다. 예) josa('미나', '은', '는') → '는'
// 마지막 글자가 한글이 아니면(영문, 숫자, 이모지 등) 판단할 수 없어서 '은(는)' 형태로 둔다.
export function josa(word, withBatchim, withoutBatchim) {
  const text = String(word ?? '').trim()
  const last = text.charCodeAt(text.length - 1)

  if (last >= HANGUL_START && last <= HANGUL_END) {
    return (last - HANGUL_START) % 28 !== 0 ? withBatchim : withoutBatchim
  }
  return `${withBatchim}(${withoutBatchim})`
}

// 이름과 조사를 붙여서 돌려준다. 예) withJosa('미나', '은', '는') → '미나는'
export function withJosa(word, withBatchim, withoutBatchim) {
  return `${word}${josa(word, withBatchim, withoutBatchim)}`
}