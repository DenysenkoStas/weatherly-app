import { useState } from 'react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { WeatherDaily, WeatherHourly } from '../../types'
import type { HighSpread, Outfit } from '../../utils'
import { en } from '../../locales'
import { ForecastCard } from './ForecastCard'

const days = ['2026-11-23', '2026-11-24', '2026-11-25']

const forecast: WeatherDaily = {
  time: days,
  weather_code: [0, 3, 61],
  temperature_2m_max: [5, 4, 3],
  temperature_2m_min: [-1, -2, -3],
  sunrise: days.map((day) => `${day}T07:40`),
  sunset: days.map((day) => `${day}T16:30`),
  daylight_duration: [31000, 30900, 0],
  precipitation_probability_max: [0, 10, 80],
  uv_index_max: [1.2, 3.4, null],
  precipitation_sum: [0, 2.35, 5],
  wind_speed_10m_max: [4, 7.2, 9],
  wind_gusts_10m_max: [9, 14.4, null],
}

const hourlyTimes = days.flatMap((day) => [`${day}T12:00`, `${day}T13:00`])

const hourly: WeatherHourly = {
  time: hourlyTimes,
  temperature_2m: hourlyTimes.map(() => 2),
  apparent_temperature: hourlyTimes.map(() => -1),
  wind_speed_10m: hourlyTimes.map(() => 5),
  wind_direction_10m: hourlyTimes.map(() => 225),
  wind_gusts_10m: hourlyTimes.map(() => 6),
  precipitation: hourlyTimes.map((_, i) => (i === 1 ? 0.4 : 0)),
  snowfall: hourlyTimes.map(() => 0),
  weather_code: hourlyTimes.map(() => 3),
  precipitation_probability: hourlyTimes.map(() => 0),
  uv_index: hourlyTimes.map(() => 0),
  is_day: hourlyTimes.map(() => 1),
}

interface ForecastProps {
  hours?: WeatherHourly
  highSpread?: HighSpread
  outfit?: Outfit
  onOutfitDetails?: () => void
}

function Forecast({ hours = hourly, highSpread, outfit, onOutfitDetails }: ForecastProps) {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0)
  return (
    <ForecastCard
      forecast={forecast}
      hourly={hours}
      timezone="UTC"
      coords={{ lat: 49.59, lon: 34.55 }}
      units={{ temperature: 'celsius', wind: 'ms' }}
      highSpread={highSpread ?? null}
      selectedDayIndex={selectedDayIndex}
      onSelectDay={setSelectedDayIndex}
      outfit={outfit ?? null}
      onOutfitDetails={onOutfitDetails ?? (() => {})}
      t={{ ...en, temp_unit: '°C', wind_unit: 'm/s' }}
    />
  )
}

describe('ForecastCard day tabs', () => {
  // jsdom has no Element.scrollTo, which the card uses to center the current hour
  const originalScrollTo = Element.prototype.scrollTo
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn()
  })
  afterAll(() => {
    Element.prototype.scrollTo = originalScrollTo
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps a single tab in the Tab order', () => {
    render(<Forecast />)

    const tabs = screen.getAllByRole('tab')
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1])
  })

  it('labels the days after today with the weekday and the day of the month', () => {
    render(<Forecast />)

    const labels = screen.getAllByRole('tab').map((tab) => tab.firstElementChild?.textContent)
    expect(labels).toEqual(['Today', 'Tue 24', 'Wed 25'])
  })

  it('names the selected day in full above the hours, except for today', () => {
    render(<Forecast />)
    const heading = () => screen.getByRole('heading', { level: 2 }).textContent

    expect(heading()).toMatch(/^Today/)
    fireEvent.click(screen.getAllByRole('tab')[1])
    expect(heading()).toMatch(/^Tuesday/)
  })

  it('moves between days with the arrow, Home and End keys', () => {
    render(<Forecast />)
    const tabs = screen.getAllByRole('tab')

    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' })
    expect(tabs[1].getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(tabs[1])

    fireEvent.keyDown(tabs[1], { key: 'End' })
    expect(tabs[2].getAttribute('aria-selected')).toBe('true')

    // Wraps around past the last day
    fireEvent.keyDown(tabs[2], { key: 'ArrowRight' })
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')

    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' })
    expect(tabs[2].getAttribute('aria-selected')).toBe('true')

    fireEvent.keyDown(tabs[2], { key: 'Home' })
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(tabs[0])
  })

  it('moves between days with the arrow keys when nothing is focused', () => {
    render(<Forecast />)
    const tabs = screen.getAllByRole('tab')
    const selected = () => tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true')

    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(selected()).toBe(2)

    // Stops at the last day instead of wrapping around: no focused tab shows where it is
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(selected()).toBe(2)

    fireEvent.keyDown(document.body, { key: 'ArrowLeft' })
    expect(selected()).toBe(1)

    // A focused control keeps its own arrows
    const radio = screen.getAllByRole('radio')[0]
    fireEvent.keyDown(radio, { key: 'ArrowLeft' })
    expect(selected()).toBe(1)
  })

  it('switches the hourly values between temperature, feels like, wind and precipitation', () => {
    render(<Forecast />)
    const hours = screen.getByRole('region', { name: en.hourly_forecast })
    const values = () =>
      within(hours)
        .getAllByRole('listitem')
        .map((item) => item.textContent)

    expect(
      (screen.getByRole('radio', { name: en.hourly_views.temperature }) as HTMLInputElement)
        .checked,
    ).toBe(true)
    expect(values()[0]).toContain('2°C')

    fireEvent.click(screen.getByRole('radio', { name: en.hourly_views.feels_like }))
    expect(values()[0]).toContain('-1°C')

    fireEvent.click(screen.getByRole('radio', { name: en.hourly_views.wind }))
    expect(values()[0]).toContain('5 m/s, SW')
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('m/s')

    fireEvent.click(screen.getByRole('radio', { name: en.hourly_views.precipitation }))
    expect(values()[1]).toContain('0.4 mm')
  })

  it('sums up the selected day', () => {
    render(<Forecast />)
    const items = () =>
      within(screen.getByRole('list', { name: en.day_summary }))
        .getAllByRole('listitem')
        .map((item) => item.textContent)

    expect(items()).toEqual([
      'Sunrise 07:40 – , Sunset 16:30',
      'UV 1, low',
      'Precipitation: 0 mm · map ↗',
      'Strongest wind: 4 m/s, gusts 9',
    ])

    fireEvent.click(screen.getAllByRole('tab')[1])
    expect(items()).toEqual([
      'Sunrise 07:40 – , Sunset 16:30',
      'UV 3, moderate',
      'Precipitation: 2.4 mm · map ↗',
      'Strongest wind: 7 m/s, gusts 14',
    ])

    // No sun, and values the model doesn't have are left out
    fireEvent.click(screen.getAllByRole('tab')[2])
    expect(items()).toEqual(['Polar night', 'Precipitation: 5 mm · map ↗', 'Strongest wind: 9 m/s'])
  })

  it('marks the days whose high the models disagree about', () => {
    render(
      <Forecast
        highSpread={{ [days[0]]: { low: 4, high: 6 }, [days[1]]: { low: -2.2, high: 5.1 } }}
      />,
    )
    const tabs = screen.getAllByRole('tab')

    expect(tabs[0].textContent).not.toContain(en.approximately)
    expect(tabs[1].textContent).toContain('about 4°C')
    expect(screen.queryByText(/High from/)).toBeNull()

    fireEvent.click(tabs[1])
    expect(screen.getByText(/High from/).textContent).toBe('High from -2° to 5°, still uncertain')
  })

  it('marks the best hours to be outside of the selected day', () => {
    vi.useFakeTimers({ now: new Date(`${days[0]}T06:00Z`), toFake: ['Date'] })
    const time = days.flatMap((day) =>
      Array.from({ length: 24 }, (_, hour) => `${day}T${String(hour).padStart(2, '0')}:00`),
    )
    const all = (value: number) => time.map(() => value)
    const hours: WeatherHourly = {
      time,
      temperature_2m: all(20),
      apparent_temperature: all(20),
      wind_speed_10m: all(3),
      wind_direction_10m: all(0),
      wind_gusts_10m: all(5),
      // Tomorrow it rains until noon
      precipitation: time.map((hour) =>
        hour > `${days[1]}T06:00` && hour <= `${days[1]}T12:00` ? 1 : 0,
      ),
      snowfall: all(0),
      weather_code: all(3),
      precipitation_probability: all(0),
      uv_index: all(0),
      is_day: all(1),
    }
    render(<Forecast hours={hours} />)
    expect(screen.queryByText(/Best outdoors/)).toBeNull()

    fireEvent.click(screen.getAllByRole('tab')[1])
    expect(screen.getByText('Best outdoors: 13:00–21:00, stays dry')).toBeTruthy()
    expect(screen.getByText('Best outdoors · stays dry')).toBeTruthy()
    expect(
      within(screen.getByRole('region', { name: en.hourly_forecast })).getAllByRole('listitem'),
    ).toHaveLength(24)

    fireEvent.click(screen.getAllByRole('tab')[2])
    expect(screen.queryByText(/Best outdoors/)).toBeNull()
  })

  it('makes the hours a focusable list with the current hour marked', () => {
    render(<Forecast />)

    const hours = screen.getByRole('region', { name: en.hourly_forecast })
    expect(hours.tabIndex).toBe(0)

    const items = within(hours).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items.filter((item) => item.getAttribute('aria-current') === 'time')).toHaveLength(1)
  })

  it('links the precipitation map of the selected day', () => {
    render(<Forecast />)
    const link = screen.getByRole('link', { name: en.precipitation_map_label })
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('href')).toBe(
      'https://maps.open-meteo.com/?variable=precipitation#10/49.59/34.55',
    )

    fireEvent.click(screen.getByRole('tab', { name: /Wed 25/ }))
    expect(link.getAttribute('href')).toBe(
      'https://maps.open-meteo.com/?variable=precipitation&time=2026-11-25T1200#10/49.59/34.55',
    )
  })
})

describe('ForecastCard outfit line', () => {
  const originalScrollTo = Element.prototype.scrollTo
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn()
  })
  afterAll(() => {
    Element.prototype.scrollTo = originalScrollTo
  })

  const outfit: Outfit = {
    level: 'freezing',
    hasEvening: true,
    parts: [],
    extras: [{ kind: 'umbrella', start: '2026-11-27T10:00', end: '2026-11-27T15:00', peak: null }],
  }

  it('says what to wear in the day summary and leads to the details', () => {
    const onOutfitDetails = vi.fn()
    render(<Forecast outfit={outfit} onOutfitDetails={onOutfitDetails} />)

    const summary = screen.getByRole('list', { name: en.day_summary })
    expect(within(summary).getByText(/Warm jacket, hat and gloves, umbrella/)).toBeTruthy()

    fireEvent.click(within(summary).getByRole('button', { name: en.outfit_more_label }))
    expect(onOutfitDetails).toHaveBeenCalledOnce()
  })

  it('has no outfit line without an outfit', () => {
    render(<Forecast />)
    expect(screen.queryByRole('button', { name: en.outfit_more_label })).toBeNull()
  })
})
