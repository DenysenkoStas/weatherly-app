import type { AirQualityHourly } from '../types'

export type AqiLevel = 'good' | 'fair' | 'moderate' | 'poor' | 'very_poor' | 'extremely_poor'

// European AQI bands (EEA): 0–20 good … 100+ extremely poor
export const AQI_LEVELS: readonly AqiLevel[] = [
  'good',
  'fair',
  'moderate',
  'poor',
  'very_poor',
  'extremely_poor',
]
const AQI_BAND = 20
const AQI_SCALE_MAX = AQI_BAND * AQI_LEVELS.length

export function getAqiLevel(aqi: number): AqiLevel {
  const index = Math.min(Math.max(Math.ceil(aqi / AQI_BAND) - 1, 0), AQI_LEVELS.length - 1)
  return AQI_LEVELS[index]
}

/** Marker position on the scale, 0–100 % */
export function getAqiScalePosition(aqi: number): number {
  return (Math.min(Math.max(aqi, 0), AQI_SCALE_MAX) / AQI_SCALE_MAX) * 100
}

export type PollenType = 'alder' | 'birch' | 'grass' | 'mugwort' | 'olive' | 'ragweed'
export type PollenLevel = 'low' | 'moderate' | 'high'

const POLLEN_LEVELS: readonly PollenLevel[] = ['low', 'moderate', 'high']

// Grains/m³ where a type becomes moderate and high. Rough values: allergenic strength differs a lot,
// so grass and ragweed matter at far lower counts than tree pollen.
const POLLEN_THRESHOLDS: Record<PollenType, readonly [moderate: number, high: number]> = {
  alder: [10, 100],
  birch: [10, 100],
  grass: [5, 50],
  mugwort: [5, 30],
  olive: [50, 200],
  ragweed: [5, 20],
}

/** null when there is practically none of it in the air */
function getPollenLevel(type: PollenType, value: number): PollenLevel | null {
  if (Math.round(value) <= 0) return null
  const [moderate, high] = POLLEN_THRESHOLDS[type]
  return value >= high ? 'high' : value >= moderate ? 'moderate' : 'low'
}

/** Levels hour by hour, and when the worst of them is expected */
export interface AirTrend<Level> {
  /** null: no pollen, or no data for that hour */
  levels: (Level | null)[]
  worst: Level
  /** null when the worst level is already here */
  start: string | null
  /** null when it lasts to the last hour */
  end: string | null
  /** When it comes back; only looked for if it is already here */
  again: string | null
}

export interface AirForecast {
  /** The current hour and the ones after it */
  hours: string[]
  /** null while the air stays good or fair */
  aqi: AirTrend<AqiLevel> | null
  /** Types that reach at least the moderate level, strongest first */
  pollen: (AirTrend<PollenLevel> & { type: PollenType })[]
  /** Types that are in the air but stay low, strongest first */
  lowPollen: PollenType[]
}

const FORECAST_HOURS = 24
// Hours of a lower level that don't split the worst period in two
const MAX_GAP = 2

function getTrend<Level>(
  hours: string[],
  levels: (Level | null)[],
  order: readonly Level[],
): AirTrend<Level> | null {
  const ranks = levels.map((level) => (level === null ? -1 : order.indexOf(level)))
  const top = Math.max(-1, ...ranks)
  if (top < 0) return null

  // [first hour, last hour] of every stretch at the worst level
  const periods: [number, number][] = []
  ranks.forEach((rank, i) => {
    if (rank !== top) return
    const last = periods.at(-1)
    if (last && i - last[1] <= MAX_GAP + 1) last[1] = i
    else periods.push([i, i])
  })

  const [[first, last], next] = periods
  return {
    levels,
    worst: order[top],
    start: first === 0 ? null : hours[first],
    end: hours[last + 1] ?? null,
    again: first === 0 && next ? hours[next[0]] : null,
  }
}

/** The next 24 hours of air quality and pollen; `now` is the current hour in the city */
export function getAirForecast(hourly: AirQualityHourly, now: string): AirForecast {
  const from = hourly.time.findIndex((time) => time >= now)
  const next = <T>(list: T[]) => (from < 0 ? [] : list.slice(from, from + FORECAST_HOURS))
  const hours = next(hourly.time)

  const aqi = getTrend(
    hours,
    next(hourly.european_aqi).map((value) => (value === null ? null : getAqiLevel(value))),
    AQI_LEVELS,
  )

  const pollen = (Object.keys(POLLEN_THRESHOLDS) as PollenType[])
    .flatMap((type) => {
      const values = next(hourly[`${type}_pollen`]).map((value) => value ?? 0)
      const levels = values.map((value) => getPollenLevel(type, value))
      const trend = getTrend(hours, levels, POLLEN_LEVELS)
      return trend ? [{ trend: { type, ...trend }, max: Math.max(...values) }] : []
    })
    .sort(
      (a, b) =>
        POLLEN_LEVELS.indexOf(b.trend.worst) - POLLEN_LEVELS.indexOf(a.trend.worst) ||
        b.max - a.max,
    )
    .map(({ trend }) => trend)

  return {
    hours,
    aqi: aqi && AQI_LEVELS.indexOf(aqi.worst) >= AQI_LEVELS.indexOf('moderate') ? aqi : null,
    pollen: pollen.filter(({ worst }) => worst !== 'low'),
    lowPollen: pollen.filter(({ worst }) => worst === 'low').map(({ type }) => type),
  }
}
