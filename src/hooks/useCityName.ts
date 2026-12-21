import { useCallback, useEffect } from 'react'
import type { Coords, Language } from '../types'
import { formatCoords } from '../utils'
import { useReverseGeocoding } from './useReverseGeocoding'

/**
 * The name of a place: the one the user picked it by, otherwise from the reverse geocoding, and
 * the coordinates if that has none; null while it loads
 */
export function useCityName(coords: Coords | null, knownName: string | null, language: Language) {
  const { cityName, nameless, fetchCityName } = useReverseGeocoding(language)

  useEffect(() => {
    if (!coords || knownName) return
    void fetchCityName(coords.lat, coords.lon)
  }, [coords, knownName, fetchCityName])

  const isMissing = !!coords && !knownName && !cityName && nameless

  /** Asks again for a name that didn't come */
  const retryName = useCallback(() => {
    if (coords && isMissing) void fetchCityName(coords.lat, coords.lon)
  }, [coords, isMissing, fetchCityName])

  return { name: knownName ?? cityName ?? (isMissing ? formatCoords(coords) : null), retryName }
}
