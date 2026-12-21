import { useCallback, useState } from 'react'
import type { Coords, FavoriteCity, GeoResult, Language } from '../types'
import { formatCoords, getPlaceName } from '../utils'
import { makeFavoriteId } from './useFavorites'

type NamedPlace = Pick<GeoResult, 'latitude' | 'longitude' | 'name'>

/**
 * Names of the places the user picked, by place id: they win over the reverse geocoding (see
 * utils/placeNames). Kept when the recent cities are cleared or a favorite is removed; a search
 * pick wins over an older favorite's name
 */
export function usePlaceNames(
  favorites: FavoriteCity[],
  recentCities: GeoResult[],
  language: Language,
) {
  const [names, setNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      [...favorites, ...[...recentCities].reverse()].map((city) => [
        makeFavoriteId(city.latitude, city.longitude),
        city.name,
      ]),
    ),
  )

  const rememberPlaceName = useCallback((city: NamedPlace) => {
    const id = makeFavoriteId(city.latitude, city.longitude)
    setNames((prev) => (prev[id] === city.name ? prev : { ...prev, [id]: city.name }))
  }, [])

  /** The picked name of the place, if it suits the language */
  const findPlaceName = useCallback(
    (coords: Coords | null) => {
      if (!coords) return null
      const name = getPlaceName(names, makeFavoriteId(coords.lat, coords.lon), language)
      // A favorite saved while its name was missing: not a name, ask for the real one
      return name === formatCoords(coords) ? null : name
    },
    [names, language],
  )

  return { findPlaceName, rememberPlaceName }
}
