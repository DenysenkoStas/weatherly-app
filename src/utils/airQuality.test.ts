import { describe, expect, it } from 'vitest'
import type { AirQualityHourly } from '../types'
import { getAirForecast, getAqiLevel, getAqiScalePosition } from './airQuality'

describe('getAqiLevel', () => {
  it('maps the European AQI bands', () => {
    expect(getAqiLevel(0)).toBe('good')
    expect(getAqiLevel(20)).toBe('good')
    expect(getAqiLevel(21)).toBe('fair')
    expect(getAqiLevel(55)).toBe('moderate')
    expect(getAqiLevel(80)).toBe('poor')
    expect(getAqiLevel(95)).toBe('very_poor')
    expect(getAqiLevel(240)).toBe('extremely_poor')
  })
})

describe('getAqiScalePosition', () => {
  it('places the marker along a 0–120 scale and clamps it', () => {
    expect(getAqiScalePosition(0)).toBe(0)
    expect(getAqiScalePosition(60)).toBe(50)
    expect(getAqiScalePosition(500)).toBe(100)
    expect(getAqiScalePosition(-5)).toBe(0)
  })
})

const pad = (n: number) => String(n).padStart(2, '0')
const time = Array.from(
  { length: 72 },
  (_, i) => `2026-08-${13 + Math.floor(i / 24)}T${pad(i % 24)}:00`,
)
const NOW = '2026-08-13T14:00'

/** Values by the hour counted from 14:00 today, `rest` everywhere else */
const series = (rest: number, values: Record<number, number> = {}) =>
  time.map((_, i) => values[i - 14] ?? rest)
const span = (from: number, to: number, value: number) =>
  Object.fromEntries(Array.from({ length: to - from }, (_, i) => [from + i, value]))

function getHourly(changes: Partial<AirQualityHourly> = {}): AirQualityHourly {
  return {
    time,
    european_aqi: series(27),
    alder_pollen: series(0),
    birch_pollen: series(0),
    grass_pollen: series(0),
    mugwort_pollen: series(0),
    olive_pollen: series(0),
    ragweed_pollen: series(0),
    ...changes,
  }
}

const forecast = (changes?: Partial<AirQualityHourly>, now = NOW) =>
  getAirForecast(getHourly(changes), now)

describe('getAirForecast', () => {
  it('covers 24 hours from the current one', () => {
    const { hours } = forecast()
    expect(hours).toHaveLength(24)
    expect(hours[0]).toBe(NOW)
    expect(hours.at(-1)).toBe('2026-08-14T13:00')
  })

  it('has nothing to show for good or fair air without pollen', () => {
    expect(forecast()).toMatchObject({ aqi: null, pollen: [], lowPollen: [] })
  })

  it('finds the worst hours of the air from the moderate level up', () => {
    expect(forecast({ european_aqi: series(30, span(4, 7, 55)) }).aqi).toMatchObject({
      worst: 'moderate',
      start: '2026-08-13T18:00',
      end: '2026-08-13T21:00',
      again: null,
    })
  })

  it('ignores the hours before now and after the next 24', () => {
    expect(forecast({ european_aqi: series(30, { [-1]: 90, 24: 90 }) }).aqi).toBeNull()
  })

  it('skips pollen outside Europe', () => {
    const none = time.map(() => null)
    expect(
      forecast({ alder_pollen: none, grass_pollen: none, ragweed_pollen: none }),
    ).toMatchObject({ pollen: [], lowPollen: [] })
  })

  it('rates each type by its own thresholds, strongest first', () => {
    const { pollen, lowPollen } = forecast({
      birch_pollen: series(40),
      grass_pollen: series(60),
      alder_pollen: series(3),
      olive_pollen: series(8),
      mugwort_pollen: series(0.4),
    })
    expect(pollen.map(({ type, worst }) => [type, worst])).toEqual([
      ['grass', 'high'],
      ['birch', 'moderate'],
    ])
    expect(lowPollen).toEqual(['olive', 'alder'])
  })

  it('leaves the ends open when the level is already here or lasts on', () => {
    const period = (values: Record<number, number>) =>
      forecast({ ragweed_pollen: series(0, values) }).pollen[0]

    expect(period(span(0, 3, 30))).toMatchObject({ start: null, end: '2026-08-13T17:00' })
    expect(period(span(20, 24, 30))).toMatchObject({ start: '2026-08-14T10:00', end: null })
    expect(period(span(0, 24, 30))).toMatchObject({ start: null, end: null, again: null })
  })

  it('names the return of a level that is already here', () => {
    const values = { ...span(0, 3, 30), ...span(17, 20, 90) }
    expect(forecast({ ragweed_pollen: series(0, values) }).pollen[0]).toMatchObject({
      start: null,
      end: '2026-08-13T17:00',
      again: '2026-08-14T07:00',
    })
  })

  it('joins hours with a gap of up to two hours', () => {
    const worst = (gap: number) =>
      forecast({
        ragweed_pollen: series(10, { ...span(2, 4, 30), ...span(4 + gap, 8 + gap, 30) }),
      }).pollen[0].end

    expect(worst(2)).toBe('2026-08-14T00:00')
    expect(worst(3)).toBe('2026-08-13T18:00')
  })
})
