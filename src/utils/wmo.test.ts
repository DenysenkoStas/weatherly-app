import { describe, expect, it } from 'vitest'
import { getWeatherLabel } from './wmo'
import { en, uk } from '../locales'

// Every code Open-Meteo documents
const CODES = [
  0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86,
  95, 96, 99,
]

describe('getWeatherLabel', () => {
  it('returns the label for a known WMO code', () => {
    expect(getWeatherLabel(3, en.weather, en.weather_unknown)).toBe('Overcast')
    expect(getWeatherLabel(3, uk.weather, uk.weather_unknown)).toBe('Хмарно')
  })

  it('uses the unknown label for a code without a translation', () => {
    expect(getWeatherLabel(42, en.weather, en.weather_unknown)).toBe('Unknown')
    expect(getWeatherLabel(42, uk.weather, uk.weather_unknown)).toBe('Невідомо')
  })

  it('has a translation for every WMO code in both languages', () => {
    for (const { weather } of [en, uk]) {
      expect(Object.keys(weather).map(Number)).toEqual(CODES)
      expect(Object.values(weather).every(Boolean)).toBe(true)
    }
  })
})
