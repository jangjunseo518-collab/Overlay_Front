const MAX_LINE = 40

// 대사를 읽기 좋게 줄바꿈한다.
// 1) 마침표, 물음표, 느낌표, 말줄임표 뒤에 공백이 오면 줄을 바꾼다. (3.5 처럼 뒤에 공백이 없으면 그대로)
// 2) 한 줄이 MAX_LINE 글자보다 길면, 그 안에서 가장 뒤쪽의 쉼표 뒤에서 한 번 더 나눈다.
// 이미 들어 있는 줄바꿈(\n)은 그대로 둔다.
export function formatDialogue(text) {
  const source = String(text ?? '').trim()
  if (!source) return ''
  const sentences = source.replace(/([.!?…]+["'”’)\]」』]*)[ \t]+/g, '$1\n')
  return sentences.split('\n').map(splitLongLine).join('\n')
}

function splitLongLine(line) {
  if (line.length <= MAX_LINE) return line
  const head = line.slice(0, MAX_LINE)
  const cut = Math.max(head.lastIndexOf(', '), head.lastIndexOf('，'))
  if (cut < 8) return line // 쉼표가 너무 앞쪽이면 나누지 않고 화면 폭에 맡긴다
  const left = line.slice(0, cut + 1)
  const right = line.slice(cut + 1).trim()
  return `${left}\n${splitLongLine(right)}`
}