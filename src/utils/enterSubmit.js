// 데스크톱에서 Enter(Shift 없이)를 눌렀을 때만 true.
// 한글 조합 중 Enter와, 터치 기기(폰/태블릿)의 Enter는 제외한다.
export function shouldSubmitOnEnter(e) {
  if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) {
    return false
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches
}