import type { Units, WeatherHourly } from '../types'

/** What the rest of the day has more of than the best hours */
export type OutdoorReason = 'thunderstorm' | 'precipitation' | 'heat' | 'cold' | 'wind' | 'uv'

export interface OutdoorTime {
  /** First hour, "2026-07-20T07:00" */
  start: string
  /** The hour it ends at, not included */
  end: string
  reason: OutdoorReason
}

interface OutdoorOptions {
  /** The day to look at, "2026-07-20" */
  date: string
  /** The current hour in the city: the hours of today that have passed don't count */
  now: string
  /** Units of the forecast */
  units: Units
}

// Nobody plans a walk for the earlier or later hours, however light they are
const FIRST_HOUR = 7
const LAST_HOUR = 20

// An hour starts with 100 points and loses some for everything unpleasant
const MAX_SCORE = 100
const COMFORT_MIN_C = 18
const COMFORT_MAX_C = 25
const POINTS_PER_COLD_DEGREE = 1.8
const POINTS_PER_HOT_DEGREE = 5
const WET_MM = 0.1
const POINTS_FOR_WET = 20
const POINTS_PER_MM = 25
const MAX_POINTS_FOR_WET = 60
const CALM_GUSTS_MS = 8
const POINTS_PER_GUST_MS = 4
const HIGH_UV = 6
const POINTS_PER_UV = 6

const FREEZING_RAIN_CODES = [56, 57, 66, 67]
const THUNDERSTORM_CODE = 95

// Hours this close to the best one are as good
const SAME_SCORE = 10
// On a day with a smaller difference any hour will do
const MIN_DIFFERENCE = 20
// Below this even the best hour is nothing to recommend
const MIN_BEST_SCORE = 40
const MIN_HOURS = 2

type Penalties = Record<OutdoorReason, number>

function getPenalties(hourly: WeatherHourly, i: number, units: Units): Penalties {
  const feelsLike =
    units.temperature === 'fahrenheit'
      ? ((hourly.apparent_temperature[i] - 32) * 5) / 9
      : hourly.apparent_temperature[i]
  // Gusts, precipitation and the weather code describe the hour before their time: the next value.
  // Precipitation and the code also count by their own time, where the forecast shows their icon
  const gusts = (hourly.wind_gusts_10m[i + 1] ?? 0) / (units.wind === 'kmh' ? 3.6 : 1)
  const amount = Math.max(hourly.precipitation[i] ?? 0, hourly.precipitation[i + 1] ?? 0)
  const codes = [hourly.weather_code[i], hourly.weather_code[i + 1] ?? 0]
  const uv = hourly.uv_index[i] ?? 0

  const isIcy = codes.some((code) => FREEZING_RAIN_CODES.includes(code))
  const wet =
    amount >= WET_MM ? Math.min(MAX_POINTS_FOR_WET, POINTS_FOR_WET + amount * POINTS_PER_MM) : 0

  return {
    thunderstorm: codes.some((code) => code >= THUNDERSTORM_CODE) ? MAX_SCORE : 0,
    precipitation: isIcy ? MAX_SCORE : wet,
    heat: Math.max(0, feelsLike - COMFORT_MAX_C) * POINTS_PER_HOT_DEGREE,
    cold: Math.max(0, COMFORT_MIN_C - feelsLike) * POINTS_PER_COLD_DEGREE,
    wind: Math.max(0, gusts - CALM_GUSTS_MS) * POINTS_PER_GUST_MS,
    uv: uv >= HIGH_UV ? (uv - HIGH_UV + 1) * POINTS_PER_UV : 0,
  }
}

function getScore(penalties: Penalties): number {
  const lost = Object.values(penalties).reduce((sum, points) => sum + points, 0)
  return Math.max(0, MAX_SCORE - lost)
}

/** The penalty that sets the rest of the day apart from the best hours the most */
function getReason(best: Penalties[], rest: Penalties[]): OutdoorReason {
  const average = (hours: Penalties[], reason: OutdoorReason) =>
    hours.reduce((sum, penalties) => sum + penalties[reason], 0) / hours.length
  const getDifference = (reason: OutdoorReason) => average(rest, reason) - average(best, reason)

  return (Object.keys(best[0]) as OutdoorReason[]).reduce((top, reason) =>
    getDifference(reason) > getDifference(top) ? reason : top,
  )
}

/**
 * The best daylight hours of a day to be outside; null when the hours are much the same,
 * or when none of them is good
 */
export function getOutdoorTime(
  hourly: WeatherHourly,
  { date, now, units }: OutdoorOptions,
): OutdoorTime | null {
  const hours = hourly.time.flatMap((time, i) => {
    const hour = Number(time.slice(11, 13))
    const isOffered =
      time.startsWith(date) &&
      time >= now &&
      hour >= FIRST_HOUR &&
      hour <= LAST_HOUR &&
      hourly.is_day[i] === 1
    return isOffered ? [{ index: i, penalties: getPenalties(hourly, i, units) }] : []
  })
  if (hours.length <= MIN_HOURS) return null

  const scores = hours.map(({ penalties }) => getScore(penalties))
  const top = Math.max(...scores)
  if (top < MIN_BEST_SCORE || top - Math.min(...scores) < MIN_DIFFERENCE) return null

  // The longest stretch of good hours, the earlier one of equals
  let best = { start: 0, end: 0 }
  let start = 0
  scores.forEach((score, i) => {
    if (score < top - SAME_SCORE) start = i + 1
    else if (i + 1 - start > best.end - best.start) best = { start, end: i + 1 }
  })
  if (best.end - best.start < MIN_HOURS) return null

  const end = hourly.time[hours[best.end - 1].index + 1]
  if (!end) return null

  const penalties = hours.map((hour) => hour.penalties)
  return {
    start: hourly.time[hours[best.start].index],
    end,
    reason: getReason(penalties.slice(best.start, best.end), [
      ...penalties.slice(0, best.start),
      ...penalties.slice(best.end),
    ]),
  }
}
