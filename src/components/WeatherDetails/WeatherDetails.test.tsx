import { describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { PressureUnit, WeatherCurrent } from '../../types'
import { en } from '../../locales'
import { WeatherDetails } from './WeatherDetails'

const weather: WeatherCurrent = {
  time: '2026-12-17T12:00',
  temperature_2m: -4,
  apparent_temperature: -8,
  relative_humidity_2m: 80,
  wind_speed_10m: 5,
  wind_direction_10m: 225,
  wind_gusts_10m: 9.4,
  pressure_msl: 1010,
  visibility: 13_700,
  uv_index: 0,
  is_day: 0,
  weather_code: 3,
}

function renderDetails(
  daylightDuration: number,
  current: Partial<WeatherCurrent> = {},
  pressureUnit: PressureUnit = 'hpa',
) {
  render(
    <WeatherDetails
      weather={{ ...weather, ...current }}
      sun={{ sunrise: '2026-12-17T07:40', sunset: '2026-12-17T16:30', daylightDuration }}
      pressureUnit={pressureUnit}
      t={{ ...en, temp_unit: '°C', wind_unit: 'm/s' }}
    />,
  )
}

describe('WeatherDetails sun block', () => {
  it('shows the sunrise, the sunset and the daylight', () => {
    renderDetails(31_800)

    expect(screen.getByText(en.sunrise)).toBeTruthy()
    expect(screen.getByText(en.sunset)).toBeTruthy()
    expect(screen.getByText(`${en.daylight} 8 h 50 min`)).toBeTruthy()
  })

  it.each([
    [0, en.polar_night],
    [86_400, en.polar_day],
  ])('names the polar day or night instead (%i s of daylight)', (daylightDuration, label) => {
    renderDetails(daylightDuration)

    expect(screen.getByText(label)).toBeTruthy()
    expect(screen.queryByText(en.sunrise)).toBeNull()
    expect(screen.queryByText(en.sunset)).toBeNull()
  })
})

describe('WeatherDetails gusts and visibility', () => {
  it('adds the gusts to the wind direction', () => {
    renderDetails(31_800)

    expect(screen.getByText(/up to\s9/)).toBeTruthy()
    expect(screen.getByText(', gusts 9')).toBeTruthy()
  })

  it('leaves out gusts no stronger than the wind', () => {
    renderDetails(31_800, { wind_gusts_10m: 5.3 })

    expect(screen.queryByText(/up to/)).toBeNull()
    expect(screen.queryByText(/gusts/)).toBeNull()
  })

  it.each([
    [13_700, '14 km', 'good'],
    [680, '700 m', 'poor'],
  ] as const)('shows %i m of visibility as %s', (visibility, value, level) => {
    renderDetails(31_800, { visibility })

    expect(screen.getByText(value)).toBeTruthy()
    expect(screen.getByText(en.visibility_levels[level])).toBeTruthy()
  })
})

describe('WeatherDetails pressure', () => {
  it('shows hPa or millimetres of mercury under the number', () => {
    renderDetails(31_800)
    expect(screen.getByText('1010')).toBeTruthy()
    expect(screen.getByText(en.pressure_units.hpa)).toBeTruthy()
    cleanup()

    renderDetails(31_800, {}, 'mmhg')
    expect(screen.getByText('758')).toBeTruthy()
    expect(screen.getByText(en.pressure_units.mmhg)).toBeTruthy()
  })
})
