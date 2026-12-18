import type { Coords } from '../types'

const MAP_URL = 'https://maps.open-meteo.com/'
// Close enough that villages are named, so the place is easy to find (the map has no marker);
// the model's ~9 km cells are still clear, and zooming out shows the rain on its way
const MAP_ZOOM = 10
// Other days open at midday in the city
const MIDDAY = 12

// "GMT+02:00" → 120; "GMT" → 0
function getOffsetMinutes(timeZone: string, date: Date): number {
  const name =
    new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(date)
      .find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  const match = name.match(/([+-])(\d{2}):(\d{2})/)
  if (!match) return 0
  const minutes = Number(match[2]) * 60 + Number(match[3])
  return match[1] === '-' ? -minutes : minutes
}

/**
 * The precipitation map of Open-Meteo around the city. Without a date it opens at the current
 * hour; with one (a "YYYY-MM-DD" of the city) at the city's midday of that day. The map takes
 * the time in UTC and keeps to the last hour it has for days past its forecast.
 */
export function getPrecipitationMapUrl(coords: Coords, date?: string, timeZone = 'UTC'): string {
  const url = new URL(MAP_URL)
  url.searchParams.set('variable', 'precipitation')

  if (date) {
    const [year, month, day] = date.split('-').map(Number)
    const localMidday = Date.UTC(year, month - 1, day, MIDDAY)
    const utc = new Date(localMidday - getOffsetMinutes(timeZone, new Date(localMidday)) * 60_000)
    // The map has whole hours only
    url.searchParams.set('time', `${utc.toISOString().slice(0, 13)}00`)
  }

  const lat = Number(coords.lat.toFixed(2))
  const lon = Number(coords.lon.toFixed(2))
  url.hash = `${MAP_ZOOM}/${lat}/${lon}`
  return url.toString()
}
