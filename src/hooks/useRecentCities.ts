import { useCallback, useState } from 'react'
import type { GeoResult } from '../types'
import { makeFavoriteId } from './useFavorites'

const STORAGE_KEY = 'weatherly_recent_cities'
// More than the search shows: the favorites and the city on screen are left out there
const MAX_STORED = 10

function load(): GeoResult[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function save(cities: GeoResult[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cities))
  } catch {
    // Storage can be full or disabled (private mode) — remembering the cities is optional
  }
}

const getId = (city: GeoResult) => makeFavoriteId(city.latitude, city.longitude)

/** Cities picked in the search, the latest first */
export function useRecentCities() {
  const [recentCities, setRecentCities] = useState<GeoResult[]>(load)

  const addRecentCity = useCallback((city: GeoResult) => {
    setRecentCities((prev) => {
      const id = getId(city)
      const next = [city, ...prev.filter((other) => getId(other) !== id)].slice(0, MAX_STORED)
      save(next)
      return next
    })
  }, [])

  const clearRecentCities = useCallback(() => {
    setRecentCities([])
    save([])
  }, [])

  return { recentCities, addRecentCity, clearRecentCities }
}
