import type { PartOfDay } from './uiRules.ts'

/** Where the sun (or moon) sits for each part of the day, as % of the screen. */
const LIGHT: Record<PartOfDay, { x: number; y: number }> = {
  dawn: { x: 22, y: 58 },
  day: { x: 74, y: 18 },
  dusk: { x: 80, y: 60 },
  night: { x: 70, y: 16 },
}

/** A few fixed stars, so the sky doesn't change on every render. */
const STARS = [
  [8, 12, 1.2], [15, 30, 0.8], [23, 8, 1], [31, 22, 0.7], [38, 14, 1.3], [46, 5, 0.8], [52, 26, 0.9],
  [58, 11, 0.7], [64, 33, 1.1], [81, 9, 0.8], [86, 28, 1.2], [92, 15, 0.7], [97, 36, 0.9], [4, 40, 0.8],
  [27, 42, 0.7], [43, 36, 1], [55, 44, 0.6], [76, 40, 0.8], [11, 4, 0.9], [69, 6, 1],
] as const

/**
 * A painted landscape that follows the clock: dawn, day, dusk and night, each
 * with its own sky, light and three ridges of hills. Pure decoration.
 */
export function Scene({ part }: { part: PartOfDay }) {
  const light = LIGHT[part]
  return (
    <div className={`scene scene-${part}`} aria-hidden>
      <div className="scene-sky" />
      {part === 'night' && (
        <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          {STARS.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={`${x}%`} cy={`${y}%`} r={r} className="scene-star" />
          ))}
        </svg>
      )}
      <div className="scene-light" style={{ left: `${light.x}%`, top: `${light.y}%` }} />
      <svg className="scene-hills" viewBox="0 0 1440 420" preserveAspectRatio="none">
        <path
          className="scene-far"
          d="M0 210 C120 170 210 150 320 175 S520 120 640 140 S860 95 980 130 S1220 160 1320 120 S1420 110 1440 115 V420 H0Z"
        />
        <path
          className="scene-mid"
          d="M0 270 C140 240 230 215 360 250 S560 300 700 250 S930 190 1080 235 S1320 270 1440 225 V420 H0Z"
        />
        <path className="scene-near" d="M0 340 C180 300 300 320 460 345 S760 380 920 330 S1240 300 1440 335 V420 H0Z" />
      </svg>
      <div className="scene-veil" />
    </div>
  )
}
