import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { WeatherCurrent } from '../../types'
import { en } from '../../locales'
import { WeatherDetails } from './WeatherDetails'

const weather: WeatherCurrent = {
  time: '2026-12-17T12:00',
  temperature_2m: -4,
  apparent_temperature: -8,
  relative_humidity_2m: 80,
  wind_speed_10m: 5,
  wind_direction_10m: 225,
  pressure_msl: 1010,
  precipitation: 0,
  uv_index: 0,
  is_day: 0,
  weather_code: 3,
}

function renderDetails(daylightDuration: number) {
  render(
    <WeatherDetails
      weather={weather}
      sun={{ sunrise: '2026-12-17T07:40', sunset: '2026-12-17T16:30', daylightDuration }}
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
