export const SLOT_LABEL = {
  DAWN: '새벽', MORNING: '아침', NOON: '낮', AFTERNOON: '오후', EVENING: '저녁', NIGHT: '밤',
}

export const SEASON_LABEL = {
  SPRING: '봄', SUMMER: '여름', AUTUMN: '가을', WINTER: '겨울',
}

export const WEATHER_LABEL = {
  CLEAR: '맑음', RAIN: '비', SNOW: '눈',
}

// 시간대별로 배경 위에 덮는 색
export const SLOT_TINT = {
  DAWN: 'rgba(80, 90, 160, 0.28)',
  MORNING: 'rgba(255, 225, 170, 0.10)',
  NOON: 'rgba(0, 0, 0, 0)',
  AFTERNOON: 'rgba(255, 190, 110, 0.12)',
  EVENING: 'rgba(230, 110, 70, 0.25)',
  NIGHT: 'rgba(10, 16, 60, 0.50)',
}

// 배경 그림이 없을 때 장소 종류별로 대신 칠하는 색
export const KIND_GRADIENT = {
  TOWN: 'linear-gradient(#9db4c8 0%, #c9b79c 60%, #8a7a62 100%)',
  BUILDING: 'linear-gradient(#6b5440, #3b2d22)',
  WILD: 'linear-gradient(#7aa27a, #3f5c3f)',
  STAGE: 'linear-gradient(#59607a, #252a3a)',
}