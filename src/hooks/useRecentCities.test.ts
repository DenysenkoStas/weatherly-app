import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import type { GeoResult } from '../types'
import { useRecentCities } from './useRecentCities'

const STORAGE_KEY = 'weatherly_recent_cities'

const city = (id: number): GeoResult => ({
  id,
  name: `City ${id}`,
  country: 'Ukraine',
  country_code: 'UA',
  latitude: id,
  longitude: id,
})

const ids = (cities: GeoResult[]) => cities.map(({ id }) => id)

describe('useRecentCities', () => {
  beforeEach(() => localStorage.clear())

  it('puts the latest city first, without repeats', () => {
    const { result } = renderHook(() => useRecentCities())
    act(() => result.current.addRecentCity(city(1)))
    act(() => result.current.addRecentCity(city(2)))
    act(() => result.current.addRecentCity(city(1)))

    expect(ids(result.current.recentCities)).toEqual([1, 2])
  })

  it('keeps the last ten cities for the next visit', () => {
    const { result } = renderHook(() => useRecentCities())
    for (let id = 1; id <= 12; id++) act(() => result.current.addRecentCity(city(id)))

    const { result: next } = renderHook(() => useRecentCities())
    expect(ids(next.current.recentCities)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3])
  })

  it('clears the list and the storage', () => {
    const { result } = renderHook(() => useRecentCities())
    act(() => result.current.addRecentCity(city(1)))
    act(() => result.current.clearRecentCities())

    expect(result.current.recentCities).toEqual([])
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[]')
  })

  it.each(['not json', '{"id":1}'])('starts empty when the storage holds %s', (value) => {
    localStorage.setItem(STORAGE_KEY, value)
    const { result } = renderHook(() => useRecentCities())
    expect(result.current.recentCities).toEqual([])
  })
})
