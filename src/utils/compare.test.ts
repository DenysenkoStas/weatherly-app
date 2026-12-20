import { describe, expect, it } from 'vitest'
import {
  getCompareHours,
  haveDifferentClocks,
  parseCompareParam,
  withCompareParam,
} from './compare'

describe('parseCompareParam', () => {
  it('reads the second city from vs', () => {
    expect(parseCompareParam('?lat=49.59&lon=34.55&vs=50.45,30.52')).toEqual({
      lat: 50.45,
      lon: 30.52,
    })
  })

  it('ignores a missing, empty or broken value', () => {
    expect(parseCompareParam('?lat=49.59&lon=34.55')).toBeNull()
    expect(parseCompareParam('?vs=')).toBeNull()
    expect(parseCompareParam('?vs=50.45')).toBeNull()
    expect(parseCompareParam('?vs=95,30')).toBeNull()
    expect(parseCompareParam('?vs=abc,def')).toBeNull()
  })
})

describe('withCompareParam', () => {
  const href = 'https://example.com/app/?lat=49.59&lon=34.55'

  it('adds the second city with a readable comma, rounded like lat/lon', () => {
    expect(withCompareParam(href, { lat: 50.45466, lon: 30.5238 })).toBe(
      'https://example.com/app/?lat=49.59&lon=34.55&vs=50.45,30.52',
    )
  })

  it('removes it', () => {
    expect(withCompareParam(`${href}&vs=50.45,30.52`, null)).toBe(href)
  })
})

const day = (date: string) => Array.from({ length: 24 }, (_, h) => `${date}T${pad(h)}:00`)
const pad = (n: number) => String(n).padStart(2, '0')

// Two days of hours, the temperature equal to the hour of the day (0…23, 0…23)
function city(timeZone: string) {
  const time = [...day('2026-12-21'), ...day('2026-12-22')]
  return { time, temperature: time.map((t) => Number(t.slice(11, 13))), timeZone }
}

describe('haveDifferentClocks', () => {
  it('is true only when the clocks show different times on that date', () => {
    expect(haveDifferentClocks('Europe/Kyiv', 'Europe/Kyiv', '2026-12-21')).toBe(false)
    // Different zones, same offset
    expect(haveDifferentClocks('Europe/Kyiv', 'Europe/Helsinki', '2026-12-21')).toBe(false)
    expect(haveDifferentClocks('Europe/Kyiv', 'Europe/London', '2026-12-21')).toBe(true)
  })
})

describe('getCompareHours', () => {
  const kyiv = city('Europe/Kyiv')

  it('lines up the hours by each city’s clock in local mode', () => {
    const hours = getCompareHours(kyiv, city('Asia/Tokyo'), '2026-12-21', 'local')
    expect(hours.time).toHaveLength(24)
    expect(hours.a[13]).toBe(13)
    expect(hours.b[13]).toBe(13)
    expect(hours.timeB).toBeNull()
  })

  it('takes the second city at the same moments in same mode', () => {
    // Tokyo is 7 hours ahead of Kyiv in winter
    const hours = getCompareHours(kyiv, city('Asia/Tokyo'), '2026-12-21', 'same')
    expect(hours.time[0]).toBe('2026-12-21T00:00')
    expect(hours.timeB?.[0]).toBe('2026-12-21T07:00')
    expect(hours.a[0]).toBe(0)
    expect(hours.b[0]).toBe(7)
    expect(hours.b[16]).toBe(23)
    // 17:00 in Kyiv is midnight of the next day in Tokyo
    expect(hours.timeB?.[17]).toBe('2026-12-22T00:00')
    expect(hours.b[17]).toBe(0)
  })

  it('leaves the moments past the second city’s forecast empty', () => {
    // New York is 7 hours behind; its forecast starts at its midnight, 07:00 in Kyiv
    const hours = getCompareHours(kyiv, city('America/New_York'), '2026-12-21', 'same')
    expect(hours.b.slice(0, 7)).toEqual(Array(7).fill(null))
    expect(hours.b[7]).toBe(0)
  })

  it('interpolates between whole hours for a half-hour offset', () => {
    // Kolkata is 3.5 hours ahead: 00:00 in Kyiv is 03:30 there
    const hours = getCompareHours(kyiv, city('Asia/Kolkata'), '2026-12-21', 'same')
    expect(hours.timeB?.[0]).toBe('2026-12-21T03:30')
    expect(hours.b[0]).toBe(3.5)
  })
})
