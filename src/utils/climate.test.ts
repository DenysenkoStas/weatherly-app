import { describe, expect, it } from 'vitest'
import { compareWithNormal, getArchivePeriods, getNormalHigh } from './climate'

describe('getArchivePeriods', () => {
  it('covers the month and a week around it in each year of 1991–2020', () => {
    const periods = getArchivePeriods('2026-12')

    expect(periods).toHaveLength(30)
    expect(periods[0]).toEqual({ start: '1991-11-24', end: '1992-01-07' })
    expect(periods.at(-1)).toEqual({ start: '2020-11-24', end: '2021-01-07' })
  })

  it('takes 45 days in leap years too', () => {
    const lengths = getArchivePeriods('2028-02').map(
      ({ start, end }) => (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1,
    )

    expect(new Set(lengths)).toEqual(new Set([45]))
  })
})

describe('getNormalHigh', () => {
  // Each high is its place in the period: 0 is a week before the 1st
  const year = { daily: { temperature_2m_max: Array.from({ length: 45 }, (_, i) => i) } }

  it('averages the week before and after the date', () => {
    // The 1st is at 7, the 31st at 37
    expect(getNormalHigh([year, year], '2026-12-01')).toBe(7)
    expect(getNormalHigh([year, year], '2026-12-31')).toBe(37)
  })

  it('averages over the years', () => {
    const warmer = { daily: { temperature_2m_max: Array<number>(45).fill(27) } }

    expect(getNormalHigh([year, warmer], '2026-12-11')).toBe(22)
  })

  it('skips missing values', () => {
    const gaps = { daily: { temperature_2m_max: Array<null>(45).fill(null) } }

    expect(getNormalHigh([year, gaps], '2026-12-01')).toBe(7)
    expect(getNormalHigh([gaps], '2026-12-01')).toBeNull()
  })
})

describe('compareWithNormal', () => {
  it('compares the rounded temperatures', () => {
    expect(compareWithNormal(3.8, -0.9, 'celsius')).toEqual({
      difference: 5,
      high: 4,
      normalHigh: -1,
    })
    expect(compareWithNormal(-6.2, -0.9, 'celsius')?.difference).toBe(-5)
  })

  it('says nothing about a day close to normal', () => {
    expect(compareWithNormal(1, -1, 'celsius')).toBeNull()
    expect(compareWithNormal(2, -1, 'celsius')?.difference).toBe(3)
  })

  it('converts the normal to °F and uses a wider threshold there', () => {
    // 10°C is 50°F
    expect(compareWithNormal(54, 10, 'fahrenheit')).toBeNull()
    expect(compareWithNormal(55, 10, 'fahrenheit')).toEqual({
      difference: 5,
      high: 55,
      normalHigh: 50,
    })
  })

  it('has nothing to compare until the normal is loaded', () => {
    expect(compareWithNormal(20, null, 'celsius')).toBeNull()
  })
})
