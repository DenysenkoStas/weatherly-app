import { describe, expect, it } from 'vitest'
import type { Units, WeatherHourly } from '../types'
import { getOutfit, getOutfitLevel } from './outfit'

const METRIC: Units = { temperature: 'celsius', wind: 'ms' }
const TODAY = '2026-12-20'
const TOMORROW = '2026-12-21'
const MIDNIGHT = `${TODAY}T00:00`
const HOURS = 48

type Values = Partial<Record<keyof WeatherHourly, Record<number, number>>>

/** Two quiet days that feel like 10°; `values` sets single hours */
function getHourly(values: Values = {}, usualFeel = 10): WeatherHourly {
  const series = (name: keyof WeatherHourly, usual: number) =>
    Array.from({ length: HOURS }, (_, i) => values[name]?.[i] ?? usual)
  return {
    time: Array.from({ length: HOURS }, (_, i) =>
      new Date(Date.parse(TODAY) + i * 3_600_000).toISOString().slice(0, 16),
    ),
    temperature_2m: series('temperature_2m', usualFeel),
    apparent_temperature: series('apparent_temperature', usualFeel),
    wind_speed_10m: series('wind_speed_10m', 3),
    wind_direction_10m: series('wind_direction_10m', 0),
    wind_gusts_10m: series('wind_gusts_10m', 5),
    precipitation: series('precipitation', 0),
    snowfall: series('snowfall', 0),
    weather_code: series('weather_code', 3),
    precipitation_probability: series('precipitation_probability', 0),
    uv_index: series('uv_index', 1),
    is_day: series('is_day', 1),
  }
}

/** The same value for the hours `from`…`to` */
const span = (from: number, to: number, value: number) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, value]))

describe('getOutfitLevel', () => {
  it.each([
    [-20, 'extreme'],
    [-15, 'severe'],
    [-6, 'severe'],
    [-5, 'freezing'],
    [-0.5, 'freezing'],
    [0, 'cold'],
    [4.9, 'cold'],
    [5, 'cool'],
    [11, 'cool'],
    [12, 'mild'],
    [17, 'mild'],
    [18, 'warm'],
    [23.9, 'warm'],
    [24, 'hot'],
  ] as const)('%s° → %s', (feelsLike, level) => {
    expect(getOutfitLevel(feelsLike)).toBe(level)
  })
})

describe('getOutfit', () => {
  it('goes by the coldest daylight hour and splits the day into three parts', () => {
    // Colder at night (not counted), the coldest counted hour is 7:00
    const hourly = getHourly({ apparent_temperature: { 3: -20, 7: -8, 13: -2, 20: -4 } }, -3)
    const outfit = getOutfit(hourly, { date: TODAY, now: MIDNIGHT, units: METRIC })

    expect(outfit?.level).toBe('severe')
    expect(outfit?.parts).toEqual([
      {
        part: 'morning',
        start: `${TODAY}T07:00`,
        end: `${TODAY}T12:00`,
        low: -8,
        high: -3,
        level: 'severe',
      },
      {
        part: 'day',
        start: `${TODAY}T12:00`,
        end: `${TODAY}T18:00`,
        low: -3,
        high: -2,
        level: 'freezing',
      },
      {
        part: 'evening',
        start: `${TODAY}T18:00`,
        end: `${TODAY}T22:00`,
        low: -4,
        high: -3,
        level: 'freezing',
      },
    ])
    expect(outfit?.hasEvening).toBe(true)
    expect(outfit?.extras).toEqual([])
  })

  it('leaves out the hours of today that have passed', () => {
    const hourly = getHourly({ apparent_temperature: { 8: -10 } }, 2)
    const outfit = getOutfit(hourly, { date: TODAY, now: `${TODAY}T14:00`, units: METRIC })

    expect(outfit?.level).toBe('cold')
    expect(outfit?.parts.map(({ part, start }) => [part, start])).toEqual([
      ['day', `${TODAY}T14:00`],
      ['evening', `${TODAY}T18:00`],
    ])
  })

  it('has nothing for today after the evening, but has tomorrow', () => {
    const hourly = getHourly()
    expect(getOutfit(hourly, { date: TODAY, now: `${TODAY}T22:00`, units: METRIC })).toBeNull()
    expect(
      getOutfit(hourly, { date: TOMORROW, now: `${TODAY}T22:00`, units: METRIC })?.parts,
    ).toHaveLength(3)
  })

  it('reads °F', () => {
    // 23°F is -5°C
    const hourly = getHourly({}, 23)
    const outfit = getOutfit(hourly, {
      date: TODAY,
      now: MIDNIGHT,
      units: { temperature: 'fahrenheit', wind: 'kmh' },
    })
    expect(outfit?.level).toBe('freezing')
    expect(outfit?.parts[0]).toMatchObject({ low: 23, high: 23 })
  })

  it('asks for an umbrella in the hours before the rain values', () => {
    // Values at 11 and 16 describe 10:00–11:00 and 15:00–16:00
    const hourly = getHourly({ precipitation: { ...span(11, 16, 1), 13: 0.1 } })
    const outfit = getOutfit(hourly, { date: TODAY, now: MIDNIGHT, units: METRIC })

    expect(outfit?.extras).toEqual([
      { kind: 'umbrella', start: `${TODAY}T10:00`, end: `${TODAY}T16:00`, peak: null },
    ])
  })

  it('takes snow for snow, not for rain', () => {
    // 2 cm of snow is about 2.9 mm of water
    const hourly = getHourly({ precipitation: span(9, 10, 2.9), snowfall: span(9, 10, 2) }, -3)
    const outfit = getOutfit(hourly, { date: TODAY, now: MIDNIGHT, units: METRIC })

    expect(outfit?.extras.map(({ kind, start, end }) => [kind, start, end])).toEqual([
      ['waterproof_shoes', `${TODAY}T08:00`, `${TODAY}T10:00`],
    ])
  })

  it('asks for a hood in a strong wind that is not cold', () => {
    const gusts = { wind_gusts_10m: { 15: 13, 16: 15 } }
    const mild = getOutfit(getHourly(gusts), { date: TODAY, now: MIDNIGHT, units: METRIC })
    expect(mild?.extras).toEqual([
      { kind: 'hood', start: `${TODAY}T14:00`, end: `${TODAY}T16:00`, peak: 15 },
    ])

    // A winter coat has a hood or a hat anyway
    const cold = getOutfit(getHourly(gusts, 2), { date: TODAY, now: MIDNIGHT, units: METRIC })
    expect(cold?.extras).toEqual([])

    // km/h: 40 km/h is 11 m/s, 50 km/h — 14 m/s; the peak stays in the forecast's unit
    const kmh = getOutfit(getHourly({ wind_gusts_10m: { 15: 40, 16: 50 } }), {
      date: TODAY,
      now: MIDNIGHT,
      units: { temperature: 'celsius', wind: 'kmh' },
    })
    expect(kmh?.extras).toEqual([
      { kind: 'hood', start: `${TODAY}T15:00`, end: `${TODAY}T16:00`, peak: 50 },
    ])
  })

  it('asks for sunglasses and sunscreen with a high UV', () => {
    const hourly = getHourly({ uv_index: { 11: 5.4, 12: 6.2, 13: 7.4, 14: 6 } }, 25)
    const outfit = getOutfit(hourly, { date: TODAY, now: MIDNIGHT, units: METRIC })

    expect(outfit?.level).toBe('hot')
    expect(outfit?.extras).toEqual([
      { kind: 'sun_protection', start: `${TODAY}T12:00`, end: `${TODAY}T15:00`, peak: 7 },
    ])
  })
})
