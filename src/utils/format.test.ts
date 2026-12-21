import { describe, expect, it } from 'vitest'
import { en } from '../locales'
import { formatDayOfMonth, formatDegrees, formatFullDay, formatShortDay } from './format'

describe('formatDegrees', () => {
  it('rounds, without a negative zero', () => {
    expect(formatDegrees(-2.6)).toBe('-3°')
    expect(formatDegrees(-0.3)).toBe('0°')
  })
})

describe('day labels', () => {
  // A Saturday
  const date = '2026-12-19'

  it('names the day', () => {
    expect(formatDayOfMonth(date, en)).toBe('19 December')
    expect(formatShortDay(date, false, en)).toBe('Sat 19')
    expect(formatFullDay(date, false, en)).toBe('Saturday 19 December')
  })

  it('calls the first day today', () => {
    expect(formatShortDay(date, true, en)).toBe('Today')
    expect(formatFullDay(date, true, en)).toBe('Today')
  })
})
