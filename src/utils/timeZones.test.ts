import { describe, expect, it } from 'vitest'
import { cityTimeToUtc, getOffsetMinutes, utcToCityTime } from './timeZones'

describe('getOffsetMinutes', () => {
  it('reads the offset, also with minutes and for UTC', () => {
    const winter = new Date('2026-12-21T12:00:00Z')
    expect(getOffsetMinutes('Europe/Kyiv', winter)).toBe(120)
    expect(getOffsetMinutes('America/New_York', winter)).toBe(-300)
    expect(getOffsetMinutes('Asia/Kolkata', winter)).toBe(330)
    expect(getOffsetMinutes('UTC', winter)).toBe(0)
  })
})

describe('cityTimeToUtc and utcToCityTime', () => {
  it('move between a city time and UTC', () => {
    const ms = cityTimeToUtc('2026-12-21T14:00', 'Europe/Kyiv')
    expect(new Date(ms).toISOString()).toBe('2026-12-21T12:00:00.000Z')
    expect(utcToCityTime(ms, 'Europe/Kyiv')).toBe('2026-12-21T14:00')
    expect(utcToCityTime(ms, 'America/New_York')).toBe('2026-12-21T07:00')
    expect(utcToCityTime(ms, 'Asia/Kolkata')).toBe('2026-12-21T17:30')
  })

  it('takes the offset of the date, not of today', () => {
    // Kyiv is UTC+3 in summer
    const ms = cityTimeToUtc('2026-07-01T14:00', 'Europe/Kyiv')
    expect(new Date(ms).toISOString()).toBe('2026-07-01T11:00:00.000Z')
  })

  it('is right on the day the clocks change', () => {
    // Kyiv moves to summer time at 03:00 on 29 March 2026; 05:00 is already UTC+3
    const ms = cityTimeToUtc('2026-03-29T05:00', 'Europe/Kyiv')
    expect(new Date(ms).toISOString()).toBe('2026-03-29T02:00:00.000Z')
    expect(utcToCityTime(ms, 'Europe/Kyiv')).toBe('2026-03-29T05:00')
  })
})
