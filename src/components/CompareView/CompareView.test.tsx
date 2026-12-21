import { describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { WeatherCurrent, WeatherDaily, WeatherHourly } from '../../types'
import { en } from '../../locales'
import { CompareView } from './CompareView'
import type { CompareCity } from './compareCity'

const days = ['2026-12-20', '2026-12-21']

function city(
  name: string,
  temperature: number,
  highs: number[],
  lows: number[],
  timezone = 'Europe/Kyiv',
): CompareCity {
  const weather: WeatherCurrent = {
    time: '2026-12-20T10:00',
    temperature_2m: temperature,
    apparent_temperature: temperature - 4,
    relative_humidity_2m: 70,
    wind_speed_10m: 3,
    wind_direction_10m: 180,
    wind_gusts_10m: 8,
    pressure_msl: 1015,
    visibility: 20_000,
    uv_index: 1,
    is_day: 1,
    weather_code: 3,
  }
  const forecast: WeatherDaily = {
    time: days,
    weather_code: [3, 61],
    temperature_2m_max: highs,
    temperature_2m_min: lows,
    sunrise: days.map((day) => `${day}T07:00`),
    sunset: days.map((day) => `${day}T16:00`),
    daylight_duration: [30_000, 30_000],
    precipitation_probability_max: [0, 80],
    uv_index_max: [1, 1],
    precipitation_sum: [0, 2.5],
    wind_speed_10m_max: [4, 4],
    wind_gusts_10m_max: [9, 9],
  }
  const time = days.flatMap((day) =>
    Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, '0')}:00`),
  )
  // The temperature rises by a degree an hour, so the hours can be told apart
  const hourly = {
    time,
    temperature_2m: time.map((_, i) => temperature + (i % 24)),
  } as WeatherHourly
  return { name, weather, forecast, hourly, timezone }
}

const POLTAVA = city('Poltava', -5, [-3, 0], [-8, -4])
const KYIV = city('Kyiv', 1.4, [3, 5], [-2, 1])

function renderView(props: Partial<Parameters<typeof CompareView>[0]> = {}) {
  const handlers = {
    onSelectDay: vi.fn(),
    onClose: vi.fn(),
    onRetry: vi.fn(),
    onRemoveSecond: vi.fn(),
    onChoose: vi.fn(),
  }
  render(
    <CompareView
      first={POLTAVA}
      second={KYIV}
      units={{ temperature: 'celsius', wind: 'ms' }}
      selectedDayIndex={0}
      choices={[]}
      t={en}
      {...handlers}
      {...props}
    />,
  )
  return handlers
}

describe('CompareView', () => {
  it('shows both cities now and which one is warmer', () => {
    renderView()
    expect(screen.getByRole('heading', { name: 'Poltava' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Kyiv' })).toBeTruthy()
    expect(screen.getByText('-5°C')).toBeTruthy()
    expect(screen.getByText('1°C')).toBeTruthy()
    expect(screen.getByText('Kyiv is 6° warmer')).toBeTruthy()
  })

  it('says when the temperature is the same', () => {
    renderView({ second: city('Kyiv', -4.6, [3, 5], [-2, 1]) })
    expect(screen.getByText('Same temperature')).toBeTruthy()
  })

  it('lists the days of both cities and picks one for the hourly chart', () => {
    const { onSelectDay } = renderView()
    const days = screen.getByRole('region', { name: '2-day forecast' })
    const tomorrow = within(days).getByRole('button', { name: /^Mon 21/ })
    expect(tomorrow.textContent).toContain('Poltava -4°…0°')
    expect(tomorrow.textContent).toContain('Kyiv 1°…5°')
    fireEvent.click(tomorrow)
    expect(onSelectDay).toHaveBeenCalledWith(1)
  })

  it('titles the hourly chart with the selected day', () => {
    renderView({ selectedDayIndex: 1 })
    expect(screen.getByRole('region', { name: 'Hourly, Monday 21 December' })).toBeTruthy()
  })

  it('offers favorites and recent cities while the second city is chosen', () => {
    const choice = { id: '50.45,30.52', name: 'Kyiv', latitude: 50.45, longitude: 30.52 }
    const { onChoose } = renderView({ second: null, choices: [choice] })
    expect(screen.queryByText(/warmer/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Kyiv' }))
    expect(onChoose).toHaveBeenCalledWith(choice)
  })

  it('closes, or removes the second city', () => {
    const { onClose, onRemoveSecond } = renderView()
    fireEvent.click(screen.getByRole('button', { name: 'Remove Kyiv from the comparison' }))
    expect(onRemoveSecond).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Close the comparison' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('closes on Escape, unless something else handles it or the focus is in a field', () => {
    const { onClose } = renderView()
    const field = document.body.appendChild(document.createElement('input'))
    fireEvent.keyDown(field, { key: 'Escape' })
    field.remove()
    // Closing the search list or the settings menu prevents the default
    document.addEventListener('keydown', (event) => event.preventDefault(), {
      capture: true,
      once: true,
    })
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()

    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('takes the focus when asked, not when opened from a link', () => {
    renderView()
    expect(document.activeElement).toBe(document.body)
    cleanup()
    renderView({ focusKey: 1 })
    expect(document.activeElement).toBe(screen.getByRole('region', { name: /^Comparison/ }))
  })

  it('reports a second city that failed to load', () => {
    renderView({
      second: {
        name: null,
        weather: null,
        forecast: null,
        hourly: null,
        timezone: null,
        error: true,
      },
    })
    expect(screen.getByRole('alert').textContent).toBe(en.errors.fetch_failed)
  })

  it('offers to line up the hours by the moment only when the clocks differ', () => {
    renderView()
    expect(screen.queryByRole('group', { name: en.compare.time_mode })).toBeNull()

    cleanup()
    renderView({ second: city('Tokyo', 10, [12, 13], [6, 7], 'Asia/Tokyo') })
    const modes = screen.getByRole('group', { name: en.compare.time_mode })
    const rows = () => screen.getAllByRole('row')

    // Local time: 00:00 against 00:00
    expect(within(modes).getByRole('radio', { name: 'Local time' })).toHaveProperty('checked', true)
    expect(rows()[0].textContent).toBe('00:00Poltava -5°Tokyo 10°')

    // Same moment: midnight in Poltava is 07:00 in Tokyo
    fireEvent.click(within(modes).getByRole('radio', { name: 'Same moment' }))
    expect(rows()[0].textContent).toBe('00:00Poltava -5°Tokyo 07:00 17°')
    // 17:00 in Poltava is midnight of the next day in Tokyo
    expect(rows()[17].textContent).toBe('17:00Poltava 12°Tokyo 00:00 10°')

    // On the last day that midnight is past Tokyo's forecast
    cleanup()
    renderView({ second: city('Tokyo', 10, [12, 13], [6, 7], 'Asia/Tokyo'), selectedDayIndex: 1 })
    fireEvent.click(screen.getByRole('radio', { name: 'Same moment' }))
    expect(rows()[17].textContent).toBe('17:00Poltava 12°Tokyo 00:00 —')
  })
})
