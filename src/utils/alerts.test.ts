import { describe, expect, it } from 'vitest'
import type { Units, WeatherHourly, YesterdayHourly } from '../types'
import { getAlerts } from './alerts'

const METRIC: Units = { temperature: 'celsius', wind: 'ms' }
const TODAY = '2026-12-17'
const HOURS = 4 * 24

type Values = Partial<Record<keyof WeatherHourly, Record<number, number>>>

/** Four calm days at 3°; `values` sets single hours, counted from today's midnight */
function getHourly(values: Values = {}, date = TODAY, temperature = 3): WeatherHourly {
  const start = Date.parse(date)
  const series = (name: keyof WeatherHourly, calm: number) =>
    Array.from({ length: HOURS }, (_, i) => values[name]?.[i] ?? calm)
  return {
    time: Array.from({ length: HOURS }, (_, i) =>
      new Date(start + i * 3_600_000).toISOString().slice(0, 16),
    ),
    temperature_2m: series('temperature_2m', temperature),
    apparent_temperature: series('apparent_temperature', temperature),
    wind_speed_10m: series('wind_speed_10m', 3),
    wind_direction_10m: series('wind_direction_10m', 0),
    wind_gusts_10m: series('wind_gusts_10m', 6),
    precipitation: series('precipitation', 0),
    snowfall: series('snowfall', 0),
    weather_code: series('weather_code', 3),
    precipitation_probability: series('precipitation_probability', 0),
    uv_index: series('uv_index', 0),
    is_day: series('is_day', 1),
  }
}

/** The same value for the hours `from`…`to` */
const span = (from: number, to: number, value: number) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [from + i, value]))

interface Options {
  now?: string
  units?: Units
  latitude?: number
  yesterday?: YesterdayHourly | null
}

const find = (
  hourly: WeatherHourly,
  { now = `${TODAY}T12:00`, units = METRIC, latitude = 49.59, yesterday = null }: Options = {},
) => getAlerts(hourly, { now, units, latitude, yesterday })

const kinds = (...args: Parameters<typeof find>) => find(...args).map(({ kind }) => kind)

describe('getAlerts', () => {
  it('finds nothing in calm weather', () => {
    expect(find(getHourly())).toEqual([])
  })

  it('finds nothing when the forecast does not cover the current hour', () => {
    const hourly = getHourly({ wind_gusts_10m: span(0, HOURS - 1, 20) })
    expect(find(hourly, { now: '2026-12-25T12:00' })).toEqual([])
  })

  describe('time', () => {
    it('starts an hour before the first value: gusts are for the hour before their time', () => {
      const hourly = getHourly({ wind_gusts_10m: { ...span(36, 41, 16), 38: 18.4 } })
      expect(find(hourly)).toEqual([
        {
          kind: 'gusts',
          start: { time: '2026-12-18T11:00', day: 1 },
          end: { time: '2026-12-18T17:00', day: 1 },
          gusts: 18.4,
        },
      ])
    })

    it('has no start when it is already happening', () => {
      const [alert] = find(getHourly({ wind_gusts_10m: span(10, 17, 16) }))
      expect(alert.start).toBeNull()
      expect(alert.end).toEqual({ time: '2026-12-17T17:00', day: 0 })
    })

    it('skips what is over', () => {
      expect(find(getHourly({ wind_gusts_10m: span(6, 12, 16) }))).toEqual([])
    })

    it('looks 48 hours ahead', () => {
      expect(find(getHourly({ wind_gusts_10m: { 61: 16 } }))).toEqual([])

      const [alert] = find(getHourly({ wind_gusts_10m: span(58, 70, 16) }))
      expect(alert.start).toEqual({ time: '2026-12-19T09:00', day: 2 })
      expect(alert.end).toBeNull()
    })

    it('counts midnight at the end to the evening before it', () => {
      const [alert] = find(getHourly({ wind_gusts_10m: span(20, 24, 16) }))
      expect(alert.end).toEqual({ time: '2026-12-18T00:00', day: 0 })
    })

    it('has no end when it lasts for a day', () => {
      const [alert] = find(getHourly({ wind_gusts_10m: span(15, 38, 16) }))
      expect(alert.start).toEqual({ time: '2026-12-17T14:00', day: 0 })
      expect(alert.end).toBeNull()
    })

    it('joins hours with a short break and takes the nearest of separate ones', () => {
      const [joined] = find(getHourly({ wind_gusts_10m: { 15: 16, 19: 16 } }))
      expect(joined.end?.time).toBe('2026-12-17T19:00')

      const [nearest] = find(getHourly({ wind_gusts_10m: { 15: 16, 20: 17 } }))
      expect(nearest.end?.time).toBe('2026-12-17T15:00')
    })

    it('prefers later severe gusts to nearer moderate ones', () => {
      const [alert] = find(getHourly({ wind_gusts_10m: { 15: 16, 40: 26 } }))
      expect(alert).toMatchObject({ gusts: 26, start: { day: 1 } })
    })
  })

  describe('limits', () => {
    it('warns about gusts from 15 m/s', () => {
      expect(kinds(getHourly({ wind_gusts_10m: { 15: 14.9 } }))).toEqual([])
      expect(kinds(getHourly({ wind_gusts_10m: { 15: 15 } }))).toEqual(['gusts'])
    })

    it('follows the units of the forecast', () => {
      const units: Units = { temperature: 'fahrenheit', wind: 'kmh' }
      // 53.9 km/h, 95 °F = 35 °C; the rest is 70 °F, so 3 °C limits are far away
      const hourly = (gusts: number, heat: number) =>
        getHourly({ wind_gusts_10m: { 15: gusts }, temperature_2m: { 30: heat } }, TODAY, 70)

      expect(kinds(hourly(53.9, 94.9), { units })).toEqual([])
      expect(kinds(hourly(54, 95), { units })).toEqual(['gusts', 'heat'])
    })

    it('warns about ice in freezing rain and drizzle', () => {
      for (const code of [56, 57, 66, 67]) {
        expect(kinds(getHourly({ weather_code: { 20: code } }))).toEqual(['ice'])
      }
      expect(kinds(getHourly({ weather_code: { 20: 65, 21: 48 } }))).toEqual([])
    })

    it('warns about ice when wet ground freezes, not when it was dry or snowed in frost', () => {
      const cold = span(18, 30, -2)
      expect(kinds(getHourly({ precipitation: { 16: 0.5 }, temperature_2m: cold }))).toEqual([
        'ice',
      ])
      expect(kinds(getHourly({ temperature_2m: cold }))).toEqual([])
      expect(kinds(getHourly({ precipitation: { 20: 0.5 }, temperature_2m: cold }))).toEqual([])
      // Long dry by the time it freezes
      expect(kinds(getHourly({ precipitation: { 11: 0.5 }, temperature_2m: cold }))).toEqual([])
    })

    it('remembers the rain of yesterday evening after midnight', () => {
      const hourly = getHourly({ temperature_2m: span(0, 20, -2) })
      const hours = Array.from({ length: 24 }, (_, i) => i)
      const yesterday: YesterdayHourly = {
        time: hours.map((hour) => `2026-12-16T${String(hour).padStart(2, '0')}:00`),
        temperature_2m: hours.map(() => 1),
        precipitation: hours.map((hour) => (hour === 22 ? 1 : 0)),
      }
      const now = `${TODAY}T00:00`
      expect(kinds(hourly, { now, yesterday })).toEqual(['ice'])
      expect(kinds(hourly, { now })).toEqual([])
    })

    it('warns about thunderstorms', () => {
      expect(kinds(getHourly({ weather_code: { 20: 95 } }))).toEqual(['thunderstorm'])
    })

    it('warns about rain from 15 mm in 12 hours', () => {
      // Ten hours by 1.5 mm
      const [alert] = find(getHourly({ precipitation: span(21, 30, 1.5) }))
      expect(alert).toMatchObject({
        kind: 'rain',
        start: { time: '2026-12-17T20:00' },
        end: { time: '2026-12-18T06:00' },
      })
      expect(find(getHourly({ precipitation: span(21, 30, 1.4) }))).toEqual([])
      // The same amount over a longer time
      expect(find(getHourly({ precipitation: span(21, 40, 0.8) }))).toEqual([])
    })

    it('warns about snow from 7 mm of water in 12 hours and does not count it as rain', () => {
      const snowfall = (water: number) =>
        getHourly({
          precipitation: span(21, 30, water),
          snowfall: span(21, 30, water * 0.7),
        })
      expect(kinds(snowfall(0.7))).toEqual(['snow'])
      expect(kinds(snowfall(0.6))).toEqual([])
      expect(kinds(snowfall(2))).toEqual(['snow'])
    })

    it('warns about severe cold and extreme heat', () => {
      expect(kinds(getHourly({ temperature_2m: { 30: -20 } }, TODAY, -10))).toEqual(['cold'])
      expect(kinds(getHourly({ temperature_2m: { 30: -19.9 } }, TODAY, -10))).toEqual([])
      expect(kinds(getHourly({ temperature_2m: { 30: 35 } }, TODAY, 25))).toEqual(['heat'])
      expect(kinds(getHourly({ temperature_2m: { 30: 34.9 } }, TODAY, 25))).toEqual([])
    })
  })

  describe('frost', () => {
    const night = (date: string, day = 12, low = 2) =>
      getHourly({ temperature_2m: span(27, 30, low) }, date, day)
    const find48 = (date: string, options: Options & { day?: number; low?: number } = {}) =>
      find(night(date, options.day, options.low), { now: `${date}T12:00`, ...options })

    it('warns from +2° in the air', () => {
      expect(find48('2026-04-20')).toEqual([
        {
          kind: 'frost',
          start: { time: '2026-04-21T03:00', day: 1 },
          end: { time: '2026-04-21T07:00', day: 1 },
        },
      ])
      expect(find48('2026-04-20', { low: 2.1 })).toEqual([])
    })

    it('only matters in the growing season of the hemisphere', () => {
      expect(find48('2026-03-20')).toEqual([])
      expect(find48('2026-11-10')).toEqual([])
      expect(find48('2026-11-10', { latitude: -37.8 })).toHaveLength(1)
      expect(find48('2026-07-10', { latitude: -37.8 })).toEqual([])
    })

    it('ignores places where the days are cold too', () => {
      expect(find48('2026-04-20', { day: 4 })).toEqual([])
    })
  })

  it('keeps the two most important, in the order they start', () => {
    const hourly = getHourly({
      precipitation: span(14, 20, 4),
      wind_gusts_10m: span(16, 20, 18),
      weather_code: { 15: 95, 40: 66 },
    })
    expect(kinds(hourly)).toEqual(['gusts', 'ice'])
  })
})
