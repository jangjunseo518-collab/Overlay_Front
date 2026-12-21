import {SEASON_LABEL, SLOT_LABEL, WEATHER_LABEL} from './gameLabels'

// 무대 위쪽 정보 줄: 장소, 시간, 날씨, 레벨, AP
export default function GameHud({scene, onLeave}) {
  const {place, time, weather, player} = scene
  const weatherText = weather
      ? `${SEASON_LABEL[weather.season] || ''} · ${WEATHER_LABEL[weather.type] || weather.type}`
      : null
  const chip = 'rounded-[0.8cqw] bg-black/55 px-[1.6cqw] py-[0.6cqw] text-[1.9cqw]'

  return (
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-[1cqw] p-[1.6cqw]">
        <div className="flex flex-col items-start gap-[0.8cqw]">
          <div className={`${chip} text-[2.3cqw] font-bold`}>{place.name}</div>
          <div className={chip}>
            {time.dayIndex + 1}일째 {SLOT_LABEL[time.slot] || time.slot}
            {weatherText && ` · ${weatherText}`}
          </div>
        </div>
        <div className="pointer-events-auto flex flex-col items-end gap-[0.8cqw]">
          <div className="flex gap-[0.8cqw]">
            <div className={chip}>Lv.{player.level}</div>
            <div className={chip}>AP {player.ap}</div>
            <button
                type="button"
                onClick={onLeave}
                className={`${chip} hover:bg-black/80`}
            >
              나가기
            </button>
          </div>
          <div className="h-[0.8cqw] w-[20cqw] overflow-hidden rounded-full bg-black/55">
            <div
                className="h-full bg-amber-400"
                style={{
                  width: `${player.expToNext > 0
                      ? Math.min(100, (player.expInLevel / player.expToNext) * 100) : 100}%`,
                }}
            />
          </div>
        </div>
      </div>
  )
}