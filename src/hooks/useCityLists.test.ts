import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { FavoriteCity, GeoResult } from '../types'
import { useCityLists } from './useCityLists'

const recent = (n: number): GeoResult => ({
  id: n,
  name: `City ${n}`,
  country: '',
  country_code: '',
  latitude: n,
  longitude: n,
})
const favorite = (n: number): FavoriteCity => ({
  id: `${n}.00,${n}.00`,
  name: `City ${n}`,
  latitude: n,
  longitude: n,
})
const names = (cities: { name: string }[]) => cities.map((city) => city.name)

describe('useCityLists', () => {
  it('leaves the favorites and the city on screen out of the recent cities', () => {
    const { result } = renderHook(() =>
      useCityLists([favorite(1)], [recent(1), recent(2), recent(3)], '2.00,2.00'),
    )
    expect(names(result.current.shownRecentCities)).toEqual(['City 3'])
  })

  it('offers the favorites, then the recent cities to compare with, each once', () => {
    const { result } = renderHook(() =>
      useCityLists([favorite(3), favorite(1)], [recent(1), recent(2), recent(4)], '2.00,2.00'),
    )
    expect(names(result.current.compareChoices)).toEqual(['City 3', 'City 1', 'City 4'])
  })

  it('shows up to 5 recent cities and 8 to compare with', () => {
    const cities = Array.from({ length: 10 }, (_, i) => recent(i))
    const { result } = renderHook(() => useCityLists([], cities, null))
    expect(result.current.shownRecentCities).toHaveLength(5)
    expect(result.current.compareChoices).toHaveLength(8)
  })
})
