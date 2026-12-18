import { describe, expect, it } from 'vitest'
import { formatPressure } from './pressure'

describe('formatPressure', () => {
  it('rounds hPa as they are', () => {
    expect(formatPressure(1013.4, 'hpa')).toBe(1013)
  })

  it('converts to millimetres of mercury', () => {
    // The standard atmosphere
    expect(formatPressure(1013.25, 'mmhg')).toBe(760)
    expect(formatPressure(1020, 'mmhg')).toBe(765)
    expect(formatPressure(985, 'mmhg')).toBe(739)
  })
})
