import './game.css'
import {gameAssetUrl} from '../../utils/gameApi'
import {KIND_GRADIENT, SLOT_TINT} from './gameLabels'

// 무대: 가로 16:9 고정. 레이어(아래부터): 배경 -> 시간대 색 -> 날씨 -> 인물 -> 그 위 화면
function Backdrop({place}) {
  const url = gameAssetUrl(place.imageKey)
  return (
      <div
          key={place.code}
          className="game-fade-in absolute inset-0"
          style={{background: KIND_GRADIENT[place.kind] || KIND_GRADIENT.TOWN}}
      >
        {url && (
            <img
                src={url}
                alt=""
                draggable={false}
                className="h-full w-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
        )}
      </div>
  )
}

function Actor({npc, side, speaking}) {
  const url = gameAssetUrl(npc.imageKey)
  const position = side === 'left' ? 'left-[6%]' : 'right-[6%]'
  const enter = side === 'left' ? 'game-actor-enter-left' : 'game-actor-enter-right'
  return (
      <div className={`absolute bottom-0 h-[88%] w-[34%] ${position} ${enter}`}>
        <div className={`h-full w-full ${speaking ? '' : 'game-actor-dim'}`}
             style={{transition: 'filter 0.25s'}}>
          <div className="game-breathe flex h-full w-full items-end justify-center">
            {url && (
                <img
                    src={url}
                    alt={npc.name}
                    draggable={false}
                    className="max-h-full max-w-full object-contain object-bottom"
                    onError={(e) => { e.currentTarget.style.display = 'none' }}
                />
            )}
            {!url && (
                <div className="flex h-[85%] w-[55%] items-start justify-center rounded-t-full bg-black/35">
                  <span className="mt-[18%] text-[3cqw] font-bold text-white/80">{npc.name}</span>
                </div>
            )}
          </div>
        </div>
      </div>
  )
}

export default function GameStage({scene, speakerCode, children}) {
  const place = scene.place
  const tint = SLOT_TINT[scene.time.slot]
  const weatherType = scene.weather && scene.weather.type
  const visible = scene.npcs.slice(0, 2)

  return (
      <div
          className="relative mx-auto w-full select-none overflow-hidden bg-black text-white"
          style={{
            aspectRatio: '16 / 9',
            maxWidth: 'calc(100vh * 16 / 9)',
            maxHeight: '100vh',
            containerType: 'inline-size',
          }}
      >
        <Backdrop place={place} />

        <div
            className="pointer-events-none absolute inset-0"
            style={{background: tint, transition: 'background 1.5s'}}
        />

        {weatherType === 'RAIN' && (
            <div className="game-rain pointer-events-none absolute inset-0" />
        )}
        {weatherType === 'SNOW' && (
            <div className="game-snow pointer-events-none absolute inset-0" />
        )}

        {visible.map((npc, index) => (
            <Actor
                key={npc.code}
                npc={npc}
                side={index === 0 ? 'left' : 'right'}
                speaking={speakerCode == null || speakerCode === npc.code}
            />
        ))}

        {children}
      </div>
  )
}