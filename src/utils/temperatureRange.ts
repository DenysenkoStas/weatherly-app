import type { TemperatureUnit } from '../types'

// °C → the colour of the range bars: cold blues through greens to hot reds
const COLOR_STOPS: [number, string][] = [
  [-20, '#818cf8'],
  [-10, '#60a5fa'],
  [0, '#38bdf8'],
  [10, '#4ade80'],
  [20, '#facc15'],
  [30, '#fb923c'],
  [40, '#f87171'],
]

function toCelsius(value: number, unit: TemperatureUnit): number {
  return unit === 'fahrenheit' ? ((value - 32) * 5) / 9 : value
}

function mix(from: string, to: string, share: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const channels = [0, 1, 2].map((i) =>
    Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * share)
      .toString(16)
      .padStart(2, '0'),
  )
  return `#${channels.join('')}`
}

/** The colour of a temperature in °C, between the stops of the scale */
export function getTemperatureColor(celsius: number): string {
  const [first] = COLOR_STOPS
  if (celsius <= first[0]) return first[1]
  for (let i = 1; i < COLOR_STOPS.length; i++) {
    const [t1, c1] = COLOR_STOPS[i]
    if (celsius <= t1) {
      const [t0, c0] = COLOR_STOPS[i - 1]
      return mix(c0, c1, (celsius - t0) / (t1 - t0))
    }
  }
  return COLOR_STOPS[COLOR_STOPS.length - 1][1]
}

/** The colours from `min` to `max` (in the user's unit) as a CSS gradient */
export function getRangeGradient(min: number, max: number, unit: TemperatureUnit): string {
  const low = toCelsius(min, unit)
  const high = toCelsius(max, unit)
  if (high <= low) return getTemperatureColor(low)
  const stops: [number, string][] = [
    [low, getTemperatureColor(low)],
    ...COLOR_STOPS.filter(([t]) => t > low && t < high),
    [high, getTemperatureColor(high)],
  ]
  const at = (t: number) => `${Number((((t - low) / (high - low)) * 100).toFixed(1))}%`
  return `linear-gradient(to right, ${stops.map(([t, color]) => `${color} ${at(t)}`).join(', ')})`
}

export interface RangePosition {
  /** Where the day's bar starts and how wide it is, in % of the track */
  start: number
  width: number
  /** Where the current temperature sits, in % of the bar; null when not given */
  current: number | null
}

/** A day's bar on the scale shared by all days, at least `minWidth` % wide */
export function getRangePosition(
  min: number,
  max: number,
  scale: { min: number; max: number },
  current?: number,
  minWidth = 4,
): RangePosition {
  const span = Math.max(scale.max - scale.min, 1)
  const width = Math.min(Math.max(((max - min) / span) * 100, minWidth), 100)
  const start = Math.min(((min - scale.min) / span) * 100, 100 - width)
  const dot =
    current === undefined
      ? null
      : ((Math.min(Math.max(current, min), max) - min) / Math.max(max - min, 1)) * 100
  return { start, width, current: dot }
}
