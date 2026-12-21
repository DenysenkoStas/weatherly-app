import { useEffect } from 'react'
import type { Coords, Language } from '../types'
import { useReverseGeocoding } from './useReverseGeocoding'

/** The name of a place: the one the user picked it by, otherwise from the reverse geocoding */
export function useCityName(
  coords: Coords | null,
  knownName: string | null,
  language: Language,
): string | null {
  const { cityName, fetchCityName } = useReverseGeocoding(language)

  useEffect(() => {
    if (!coords || knownName) return
    void fetchCityName(coords.lat, coords.lon)
  }, [coords, knownName, fetchCityName])

  return knownName ?? cityName
}
