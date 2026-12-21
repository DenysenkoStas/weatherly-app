import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { FavoriteCity, GeoResult } from '../types'
import { usePlaceNames } from './usePlaceNames'

const favorite: FavoriteCity = {
  id: '35.69,139.69',
  name: 'Шінджюку',
  latitude: 35.69,
  longitude: 139.69,
}
const recent: GeoResult = {
  id: 1,
  name: 'Токіо',
  country: 'Японія',
  country_code: 'JP',
  latitude: 35.6895,
  longitude: 139.69171,
}
const tokyo = { lat: 35.69, lon: 139.69 }

describe('usePlaceNames', () => {
  it("prefers a search pick to an older favorite's name", () => {
    const { result } = renderHook(() => usePlaceNames([favorite], [recent], 'uk'))
    expect(result.current.findPlaceName(tokyo)).toBe('Токіо')
  })

  it('leaves out a name in another language and an unknown place', () => {
    const { result } = renderHook(() => usePlaceNames([], [recent], 'en'))
    expect(result.current.findPlaceName(tokyo)).toBeNull()
    expect(result.current.findPlaceName({ lat: 1, lon: 1 })).toBeNull()
    expect(result.current.findPlaceName(null)).toBeNull()
  })

  it("doesn't take the coordinates of a favorite without a name for its name", () => {
    const nameless = { ...favorite, name: '35.69, 139.69' }
    const { result } = renderHook(() => usePlaceNames([nameless], [], 'en'))
    expect(result.current.findPlaceName(tokyo)).toBeNull()
  })

  it('remembers a picked city also after it leaves the lists', () => {
    const { result, rerender } = renderHook(({ cities }) => usePlaceNames([], cities, 'uk'), {
      initialProps: { cities: [recent] },
    })
    act(() => result.current.rememberPlaceName({ name: 'Київ', latitude: 50.45, longitude: 30.52 }))
    rerender({ cities: [] })
    expect(result.current.findPlaceName({ lat: 50.4547, lon: 30.5238 })).toBe('Київ')
    expect(result.current.findPlaceName(tokyo)).toBe('Токіо')
  })
})
