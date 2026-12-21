import { useMemo } from 'react'
import type { FavoriteCity, GeoResult } from '../types'
import { makeFavoriteId } from './useFavorites'

const MAX_RECENT_SHOWN = 5
const MAX_COMPARE_CHOICES = 8

const toFavorite = ({ name, latitude, longitude }: GeoResult): FavoriteCity => ({
  id: makeFavoriteId(latitude, longitude),
  name,
  latitude,
  longitude,
})

/** The cities to offer next to the one on screen (`currentId`) */
export function useCityLists(
  favorites: FavoriteCity[],
  recentCities: GeoResult[],
  currentId: string | null,
) {
  // In the search: the city on screen and the favorites next to it are already at hand
  const shownRecentCities = useMemo(() => {
    const known = new Set([currentId, ...favorites.map((city) => city.id)])
    return recentCities
      .filter((city) => !known.has(makeFavoriteId(city.latitude, city.longitude)))
      .slice(0, MAX_RECENT_SHOWN)
  }, [recentCities, currentId, favorites])

  // To compare with: favorites, then recent cities
  const compareChoices = useMemo(() => {
    const seen = new Set([currentId])
    return [...favorites, ...recentCities.map(toFavorite)]
      .filter((city) => {
        if (seen.has(city.id)) return false
        seen.add(city.id)
        return true
      })
      .slice(0, MAX_COMPARE_CHOICES)
  }, [favorites, recentCities, currentId])

  return { shownRecentCities, compareChoices }
}
