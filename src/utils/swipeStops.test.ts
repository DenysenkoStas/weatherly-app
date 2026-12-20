import { describe, expect, it } from 'vitest'
import type { FavoriteCity } from '../types'
import { getSwipeIndex, getSwipeStops, getSwipeTarget } from './swipeStops'

const KYIV: FavoriteCity = { id: '50.45,30.52', name: 'Київ', latitude: 50.45, longitude: 30.52 }
const POLTAVA: FavoriteCity = {
  id: '49.59,34.55',
  name: 'Полтава',
  latitude: 49.59,
  longitude: 34.55,
}

describe('getSwipeStops', () => {
  it('puts the location before the favorites', () => {
    const stops = getSwipeStops('48.00,35.00', [KYIV, POLTAVA])
    expect(stops.map((stop) => stop.id)).toEqual(['location', KYIV.id, POLTAVA.id])
  })

  it('has only the favorites without a location', () => {
    expect(getSwipeStops(null, [KYIV]).map((stop) => stop.id)).toEqual([KYIV.id])
  })

  it('does not repeat a location that is a favorite', () => {
    const stops = getSwipeStops(POLTAVA.id, [KYIV, POLTAVA])
    expect(stops.map((stop) => stop.id)).toEqual([KYIV.id, POLTAVA.id])
  })
})

describe('getSwipeIndex', () => {
  const stops = getSwipeStops('48.00,35.00', [KYIV, POLTAVA])

  it('finds the location and the favorites', () => {
    expect(getSwipeIndex(stops, true, null)).toBe(0)
    expect(getSwipeIndex(stops, false, POLTAVA.id)).toBe(2)
  })

  it('takes the favorite that stands for the location', () => {
    expect(getSwipeIndex(getSwipeStops(POLTAVA.id, [KYIV, POLTAVA]), true, POLTAVA.id)).toBe(1)
  })

  it('is -1 for a city from the search', () => {
    expect(getSwipeIndex(stops, false, '46.48,30.72')).toBe(-1)
  })
})

describe('getSwipeTarget', () => {
  const stops = getSwipeStops('48.00,35.00', [KYIV, POLTAVA])

  it('moves one step and stops at the ends', () => {
    expect(getSwipeTarget(stops, 0, 1)).toBe(1)
    expect(getSwipeTarget(stops, 1, -1)).toBe(0)
    expect(getSwipeTarget(stops, 0, -1)).toBeNull()
    expect(getSwipeTarget(stops, 2, 1)).toBeNull()
  })

  it('goes from a city outside the stops to the first or the last one', () => {
    expect(getSwipeTarget(stops, -1, 1)).toBe(0)
    expect(getSwipeTarget(stops, -1, -1)).toBe(2)
  })

  it('has nowhere to go without stops', () => {
    expect(getSwipeTarget([], -1, 1)).toBeNull()
  })
})
