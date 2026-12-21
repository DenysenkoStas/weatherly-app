import { useCallback, useState } from 'react'
import type { Coords, FavoriteCity, GeoResult, Language } from '../types'
import { getPlaceName } from '../utils'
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
    (coords: Coords | null) =>
      getPlaceName(names, coords && makeFavoriteId(coords.lat, coords.lon), language),
    [names, language],
  )

  return { findPlaceName, rememberPlaceName }
}
