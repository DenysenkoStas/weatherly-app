import type { Units, WeatherHourly } from '../types'

/** What to wear, from the coldest the weather feels */
export type OutfitLevel =
  'extreme' | 'severe' | 'freezing' | 'cold' | 'cool' | 'mild' | 'warm' | 'hot'

/** What to take besides the clothes */
export type OutfitExtraKind = 'umbrella' | 'waterproof_shoes' | 'hood' | 'sun_protection'

export type DayPart = 'morning' | 'day' | 'evening'

export interface OutfitExtra {
  kind: OutfitExtraKind
  /** First hour, "2026-12-20T10:00" */
  start: string
  /** The hour it ends at, not included */
  end: string
  /** The strongest gusts (in the forecast's unit) or the highest UV; null for rain and snow */
  peak: number | null
}

export interface OutfitPart {
  part: DayPart
  /** First hour of the part still ahead */
  start: string
  /** The hour after its last one */
  end: string
  /** How cold and how warm it feels, rounded, in the forecast's unit */
  low: number
  high: number
  level: OutfitLevel
}

export interface Outfit {
  /** By the coldest hour of the day still ahead */
  level: OutfitLevel
  /** Whether the evening is part of it: for "warm", a sweater for the evening */
  hasEvening: boolean
  parts: OutfitPart[]
  extras: OutfitExtra[]
}

interface OutfitOptions {
  /** The day to look at, "2026-12-20" */
  date: string
  /** The current hour in the city: the hours of today that have passed don't count */
  now: string
  /** Units of the forecast */
  units: Units
}

// The hours people are out and about, as in the parts below
const PARTS: { part: DayPart; first: number; last: number }[] = [
  { part: 'morning', first: 7, last: 11 },
  { part: 'day', first: 12, last: 17 },
  { part: 'evening', first: 18, last: 21 },
]
const FIRST_HOUR = PARTS[0].first
const LAST_HOUR = PARTS[PARTS.length - 1].last

// °C of the apparent temperature: below the first number, the first level, and so on
const LEVELS: [number, OutfitLevel][] = [
  [-15, 'extreme'],
  [-5, 'severe'],
  [0, 'freezing'],
  [5, 'cold'],
  [12, 'cool'],
  [18, 'mild'],
  [24, 'warm'],
]

// Per hour
const RAIN_MM = 0.3
const SNOW_CM = 0.3
// cm of fresh snow from 1 mm of water
const SNOW_CM_PER_MM = 0.7
// m/s; in a colder wind the warm clothes have a hood or a hat anyway
const WINDY_GUSTS_MS = 12
const WINDY_FROM_C = 5
const HIGH_UV = 6

const EXTRAS: OutfitExtraKind[] = ['umbrella', 'waterproof_shoes', 'hood', 'sun_protection']

export function getOutfitLevel(feelsLikeC: number): OutfitLevel {
  return LEVELS.find(([below]) => feelsLikeC < below)?.[1] ?? 'hot'
}

/**
 * What to wear on a day, from the apparent temperature, precipitation, gusts and UV of its hours
 * from 7 to 21 (for today, from the current hour); null when none of them is ahead
 */
export function getOutfit(
  hourly: WeatherHourly,
  { date, now, units }: OutfitOptions,
): Outfit | null {
  const toCelsius = (value: number) =>
    units.temperature === 'fahrenheit' ? ((value - 32) * 5) / 9 : value
  const toMs = (value: number) => (units.wind === 'kmh' ? value / 3.6 : value)

  const hours = hourly.time.flatMap((time, i) => {
    const hour = Number(time.slice(11, 13))
    const isAhead = time.startsWith(date) && time >= now && hour >= FIRST_HOUR && hour <= LAST_HOUR
    return isAhead ? [{ index: i, hour, time }] : []
  })
  if (hours.length === 0) return null

  const feelsLike = (i: number) => hourly.apparent_temperature[i]
  // The time after an hour: the next one in the forecast, or worked out for the very last
  const after = (i: number) =>
    hourly.time[i + 1] ??
    `${hourly.time[i].slice(0, 11)}${String(Number(hourly.time[i].slice(11, 13)) + 1).padStart(2, '0')}:00`

  const parts = PARTS.flatMap(({ part, first, last }) => {
    const ahead = hours.filter(({ hour }) => hour >= first && hour <= last)
    if (ahead.length === 0) return []
    const values = ahead.map(({ index }) => feelsLike(index))
    const low = Math.min(...values)
    return [
      {
        part,
        start: ahead[0].time,
        end: after(ahead[ahead.length - 1].index),
        low: Math.round(low),
        high: Math.round(Math.max(...values)),
        level: getOutfitLevel(toCelsius(low)),
      },
    ]
  })

  // Precipitation, snow and gusts describe the hour before their time: the next value.
  // UV and the apparent temperature are the moment itself
  const conditions: Record<OutfitExtraKind, (i: number) => number | null> = {
    umbrella: (i) => {
      const water = hourly.precipitation[i + 1] ?? 0
      const snowWater = (hourly.snowfall[i + 1] ?? 0) / SNOW_CM_PER_MM
      return water - snowWater >= RAIN_MM ? 0 : null
    },
    waterproof_shoes: (i) => ((hourly.snowfall[i + 1] ?? 0) >= SNOW_CM ? 0 : null),
    hood: (i) => {
      const gusts = hourly.wind_gusts_10m[i + 1] ?? 0
      return toMs(gusts) >= WINDY_GUSTS_MS && toCelsius(feelsLike(i)) >= WINDY_FROM_C ? gusts : null
    },
    sun_protection: (i) => {
      const uv = hourly.uv_index[i] ?? 0
      return uv >= HIGH_UV ? uv : null
    },
  }

  const extras = EXTRAS.flatMap((kind) => {
    const found = hours.flatMap(({ index }) => {
      const value = conditions[kind](index)
      return value === null ? [] : [{ index, value }]
    })
    if (found.length === 0) return []
    const peak = Math.round(Math.max(...found.map(({ value }) => value)))
    return [
      {
        kind,
        start: hourly.time[found[0].index],
        end: after(found[found.length - 1].index),
        peak: kind === 'hood' || kind === 'sun_protection' ? peak : null,
      },
    ]
  })

  const lowest = Math.min(...hours.map(({ index }) => feelsLike(index)))
  return {
    level: getOutfitLevel(toCelsius(lowest)),
    hasEvening: parts.some(({ part }) => part === 'evening'),
    parts,
    extras,
  }
}
