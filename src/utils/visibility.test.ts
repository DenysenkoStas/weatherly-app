import { describe, expect, it } from 'vitest'
import { getVisibility } from './visibility'

describe('getVisibility', () => {
  it.each([
    [20, '100', 'm', 'poor'],
    [680, '700', 'm', 'poor'],
    [980, '1', 'km', 'poor'],
    [3940, '3.9', 'km', 'poor'],
    [4180, '4.2', 'km', 'moderate'],
    [9970, '10', 'km', 'good'],
    [13_700, '14', 'km', 'good'],
    [19_900, '20', 'km', 'good'],
    [20_000, '20+', 'km', 'good'],
    [56_520, '20+', 'km', 'good'],
  ])('shows %i m as %s %s, %s', (meters, value, unit, level) => {
    expect(getVisibility(meters)).toEqual({ value, unit, level })
  })
})
