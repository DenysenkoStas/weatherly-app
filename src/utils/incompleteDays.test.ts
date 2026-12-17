import { describe, expect, it } from 'vitest'
import type { WeatherResponse } from '../types'
import { dropIncompleteDays } from './incompleteDays'

const response = (lastMax: number | null) =>
  ({
    daily: {
      time: ['2026-12-31', '2027-01-01'],
      temperature_2m_max: [12, lastMax],
      precipitation_probability_max: [16, 16],
    },
    hourly: {
      time: ['2026-12-31T22:00', '2026-12-31T23:00', '2027-01-01T00:00', '2027-01-01T01:00'],
      temperature_2m: [8, 7, 6, lastMax],
    },
  }) as unknown as WeatherResponse

describe('dropIncompleteDays', () => {
  it('cuts the last day without data, with its hours', () => {
    const { daily, hourly } = dropIncompleteDays(response(null))

    expect(daily.time).toEqual(['2026-12-31'])
    expect(daily.precipitation_probability_max).toEqual([16])
    expect(hourly.time).toEqual(['2026-12-31T22:00', '2026-12-31T23:00'])
    expect(hourly.temperature_2m).toEqual([8, 7])
  })

  it('leaves a complete forecast unchanged', () => {
    const complete = response(0)
    expect(dropIncompleteDays(complete)).toBe(complete)
  })
})
