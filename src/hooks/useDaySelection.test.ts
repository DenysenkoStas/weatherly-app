import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useDaySelection } from './useDaySelection'

const poltava = { lat: 49.59, lon: 34.55 }
const kyiv = { lat: 50.45, lon: 30.52 }

function setup() {
  return renderHook(({ coords, days }) => useDaySelection(coords, days), {
    initialProps: { coords: poltava, days: 16 },
  })
}

describe('useDaySelection', () => {
  it('goes back to today for another place, not for a refresh of the same one', () => {
    const { result, rerender } = setup()
    act(() => result.current.selectDay(3))
    rerender({ coords: { ...poltava }, days: 16 })
    expect(result.current.selectedDayIndex).toBe(3)
    rerender({ coords: kyiv, days: 16 })
    expect(result.current.selectedDayIndex).toBe(0)
  })

  it('stays within the days there are', () => {
    const { result, rerender } = setup()
    act(() => result.current.selectDay(15))
    rerender({ coords: poltava, days: 15 })
    expect(result.current.selectedDayIndex).toBe(14)
  })
})
