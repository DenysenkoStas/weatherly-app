import { describe, expect, it } from 'vitest'
import type { Units, WeatherHourly } from '../types'
import { getOutdoorTime } from './outdoor'

const METRIC: Units = { temperature: 'celsius', wind: 'ms' }
const TODAY = '2026-07-20'
const TOMORROW = '2026-07-21'
const HOURS = 48

type Values = Partial<Record<keyof WeatherHourly, Record<number, number>>>

/** Two pleasant days at 20°, light from 5 to 21; `values` sets single hours of the first one */
function getHourly(values: Values = {}): WeatherHourly {
  const series = (name: keyof WeatherHourly, usual: number) =>
    Array.from({ length: HOURS }, (_, i) => values[name]?.[i] ?? usual)
  return {
    time: Array.from({ length: HOURS }, (_, i) =>
      new Date(Date.parse(TODAY) + i * 3_600_000).toISOString().slice(0, 16),
    ),
    temperature_2m: series('temperature_2m', 20),
    apparent_temperature: series('apparent_temperature', 20),
    wind_speed_10m: series('wind_speed_10m', 3),
    wind_direction_10m: series('wind_direction_10m', 0),
    wind_gusts_10m: series('wind_gusts_10m', 6),
    precipitation: series('precipitation', 0),
    snowfall: series('snowfall', 0),
    weather_code: series('weather_code', 3),
    precipitation_probability: series('precipitation_probability', 0),
    uv_index: series('uv_index', 3),
    is_day: Array.from({ length: HOURS }, (_, i) =>
      values.is_day ? (values.is_day[i] ?? 0) : Number(i % 24 >= 5 && i % 24 < 21),
    ),
  }
}

/** The same value for the hours `from`…`to` */
const span = (from: number, to: number, value: number) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, value]))

/** "07:00–11:00 heat" */
function find(values: Values, { now = `${TODAY}T00:00`, units = METRIC, date = TODAY } = {}) {
  const best = getOutdoorTime(getHourly(values), { date, now, units })
  return best && `${best.start.slice(11)}–${best.end.slice(11)} ${best.reason}`
}

describe('getOutdoorTime', () => {
  it('finds nothing when the hours are much the same', () => {
    expect(find({})).toBeNull()
    expect(find({ apparent_temperature: span(0, 23, 5) })).toBeNull()
    expect(find({ apparent_temperature: span(12, 18, 27) })).toBeNull()
  })

  it('avoids the heat', () => {
    expect(find({ apparent_temperature: span(11, 20, 31) })).toBe('07:00–11:00 heat')
  })

  it('avoids the cold', () => {
    const values = { apparent_temperature: { ...span(0, 23, 2), ...span(12, 15, 16) } }
    expect(find(values)).toBe('12:00–16:00 cold')
  })

  it('avoids the strong sun', () => {
    expect(find({ uv_index: span(10, 15, 9) })).toBe('16:00–21:00 uv')
  })

  it('reads the gusts of an hour from the next value', () => {
    expect(find({ wind_gusts_10m: span(12, 21, 15) })).toBe('07:00–11:00 wind')
  })

  it('keeps away from rain on both sides of its time', () => {
    // The rain of 14:00 falls from 13:00 on, and its icon stands at 14:00
    expect(find({ precipitation: span(8, 14, 1) })).toBe('15:00–21:00 precipitation')
    expect(find({ precipitation: span(14, 21, 1) })).toBe('07:00–13:00 precipitation')
  })

  it('avoids thunderstorms and freezing rain even without much water', () => {
    expect(find({ weather_code: span(12, 21, 95) })).toBe('07:00–11:00 thunderstorm')
    expect(find({ weather_code: span(12, 21, 66) })).toBe('07:00–11:00 precipitation')
  })

  it('takes the longest of the good stretches, the earlier one of equals', () => {
    expect(find({ precipitation: span(11, 12, 2) })).toBe('13:00–21:00 precipitation')
    // 07:00–13:00 and 15:00–21:00
    expect(find({ precipitation: { 14: 2 } })).toBe('07:00–13:00 precipitation')
  })

  it('finds nothing when the good stretch is a single hour or no hour is good', () => {
    expect(find({ precipitation: { ...span(6, 10, 2), ...span(13, 22, 2) } })).toBeNull()
    expect(find({ apparent_temperature: { ...span(0, 23, -30), 12: -18 } })).toBeNull()
  })

  it('leaves out the dark hours and the hours that have passed', () => {
    const heat = { apparent_temperature: span(11, 17, 31) }
    expect(find(heat)).toBe('07:00–11:00 heat')
    expect(find(heat, { now: `${TODAY}T09:00` })).toBe('18:00–21:00 heat')
    expect(find(heat, { now: `${TODAY}T18:00` })).toBeNull()
    expect(find(heat, { now: `${TODAY}T22:00` })).toBeNull()

    const winter = { is_day: span(8, 15, 1), precipitation: span(8, 11, 1) }
    expect(find(winter)).toBe('12:00–16:00 precipitation')
    expect(find({ ...winter, is_day: {} })).toBeNull()
  })

  it('looks only at the given day', () => {
    const values = { apparent_temperature: span(35, 47, 31) }
    expect(find(values)).toBeNull()
    expect(find(values, { date: TOMORROW })).toBe('07:00–11:00 heat')
  })

  it('works the same in °F and km/h', () => {
    const units: Units = { temperature: 'fahrenheit', wind: 'kmh' }
    const mild = span(0, 47, 68)
    expect(find({ apparent_temperature: mild, wind_gusts_10m: span(0, 47, 25) }, { units })).toBe(
      null,
    )
    expect(find({ apparent_temperature: { ...mild, ...span(11, 20, 88) } }, { units })).toBe(
      '07:00–11:00 heat',
    )
    expect(find({ apparent_temperature: mild, wind_gusts_10m: span(12, 21, 54) }, { units })).toBe(
      '07:00–11:00 wind',
    )
  })
})
