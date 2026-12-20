import type { Coords } from '../types'
import { isValidCoords } from './coords'
import { cityTimeToUtc, utcToCityTime } from './timeZones'

const PARAM = 'vs'

/** The second city of a comparison from `?vs=lat,lon`; null without one */
export function parseCompareParam(search: string): Coords | null {
  const value = new URLSearchParams(search).get(PARAM)
  if (!value) return null
  const [lat, lon] = value.split(',').map(Number)
  return isValidCoords(lat, lon) ? { lat, lon } : null
}

/** `href` with `vs` set to the second city, or removed */
export function withCompareParam(href: string, coords: Coords | null): string {
  const url = new URL(href)
  if (coords) url.searchParams.set(PARAM, `${coords.lat.toFixed(2)},${coords.lon.toFixed(2)}`)
  else url.searchParams.delete(PARAM)
  // Keep the comma readable in a shared link
  return url.toString().replace(/vs=([^&]*)%2C/, 'vs=$1,')
}

/** How the hourly chart of a comparison lines up the cities */
export type CompareTimeMode = 'local' | 'same'

interface CityHours {
  time: string[]
  temperature: number[]
  timeZone: string
}

export interface CompareHours {
  /** The hours of the first city, one per chart step */
  time: string[]
  a: (number | null)[]
  b: (number | null)[]
  /** The second city's own time at each step; null in local mode, where it is the same hour */
  timeB: string[] | null
}

const HOUR = 3_600_000

/**
 * Do the two cities' clocks differ on this date (at midday of the first)? Only then the
 * comparison offers to line them up by the moment
 */
export function haveDifferentClocks(zoneA: string, zoneB: string, date: string): boolean {
  if (zoneA === zoneB) return false
  const moment = cityTimeToUtc(`${date}T12:00`, zoneA)
  return utcToCityTime(moment, zoneA) !== utcToCityTime(moment, zoneB)
}

/**
 * The hours of a day for the comparison chart. `local`: the date's hours of each city by its own
 * clock (13:00 against 13:00). `same`: the first city's hours, and the second city at the same
 * moments; between its whole hours (India, Nepal) the value is interpolated, past its forecast —
 * null.
 */
export function getCompareHours(
  first: CityHours,
  second: CityHours,
  date: string,
  mode: CompareTimeMode,
): CompareHours {
  const indexes = (city: CityHours) =>
    city.time.flatMap((time, i) => (time.startsWith(date) ? [i] : []))
  const ia = indexes(first)
  const time = ia.map((i) => first.time[i])
  const a = ia.map((i) => first.temperature[i])

  if (mode === 'local') {
    const b = indexes(second).map((i) => second.temperature[i])
    return { time, a, b, timeB: null }
  }

  const byTime = new Map(second.time.map((t, i) => [t.slice(0, 16), second.temperature[i]]))
  const timeB = time.map((t) => utcToCityTime(cityTimeToUtc(t, first.timeZone), second.timeZone))
  const b = timeB.map((t) => {
    const exact = byTime.get(t)
    if (exact !== undefined) return exact
    const minutes = Number(t.slice(14, 16))
    const hourStart = Date.parse(`${t.slice(0, 13)}:00:00Z`)
    const before = byTime.get(`${t.slice(0, 13)}:00`)
    const after = byTime.get(new Date(hourStart + HOUR).toISOString().slice(0, 16))
    if (before === undefined || after === undefined) return null
    return before + ((after - before) * minutes) / 60
  })
  return { time, a, b, timeB }
}
