import {useEffect, useState} from 'react'
import {fetchAffinity} from '../utils/affinityApi'

// 위에서부터 보이는 순서. order가 클수록 가까운 사이
const STEPS = [
  {level: 'CLOSE', label: '친한 사이', order: 2},
  {level: 'ACQUAINTANCE', label: '아는 사이', order: 1},
  {level: 'STRANGER', label: '낯선 사이', order: 0},
]

const ORDER = {STRANGER: 0, ACQUAINTANCE: 1, CLOSE: 2}
const MIN_FILL = 0.08

function AffinityBadge({myAvatarId, botAvatarId, refreshKey = 0}) {
  const [status, setStatus] = useState(null)

  useEffect(() => {
    let cancelled = false

    fetchAffinity(myAvatarId, botAvatarId)
    .then((data) => {
      if (!cancelled) {
        setStatus(data)
      }
    })
    .catch((err) => {
      // 실패하면 그냥 숨긴다 (프로필 화면은 계속 쓸 수 있어야 한다)
      if (!cancelled) {
        console.error(err)
      }
    })

    return () => {
      cancelled = true
    }
  }, [myAvatarId, botAvatarId, refreshKey])

  if (!status) {
    return null
  }

  const current = ORDER[status.level] ?? 0
  const ratio = Math.min(1, Math.max(0, status.progress ?? 0))
  const currentLabel = STEPS.find((s) => s.order === current)?.label

  return (
      <div
          className="flex flex-col gap-1"
          role="img"
          aria-label={`호감도: ${currentLabel}`}
      >
        {STEPS.map((step) => {
          let fill = 0
          if (step.order < current) {
            fill = 1
          } else if (step.order === current) {
            fill = Math.max(ratio, MIN_FILL)
          }

          return (
              <div key={step.level} className="flex items-center gap-2">
                <div className="flex h-7 w-1.5 items-end overflow-hidden rounded-full bg-gray-200">
                  <div
                      className="w-full bg-blue-500 transition-all duration-500"
                      style={{height: `${fill * 100}%`}}
                  />
                </div>
                <span
                    className={
                      step.order === current
                          ? 'text-xs font-semibold text-gray-800'
                          : 'text-xs text-gray-400'
                    }
                >
                {step.label}
              </span>
              </div>
          )
        })}
      </div>
  )
}

export default AffinityBadge