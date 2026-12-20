import type { Coords } from '../types'
import { isValidCoords } from './coords'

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
