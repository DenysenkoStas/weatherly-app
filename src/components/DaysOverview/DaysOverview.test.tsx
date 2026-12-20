import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { WeatherDaily } from '../../types'
import { en } from '../../locales'
import { DaysOverview } from './DaysOverview'

const days = ['2026-11-23', '2026-11-24', '2026-11-25']

const forecast: WeatherDaily = {
  time: days,
  weather_code: [0, 3, 61],
  temperature_2m_max: [5, 4, 3],
  temperature_2m_min: [-1, -2, -5],
  sunrise: days.map((day) => `${day}T07:40`),
  sunset: days.map((day) => `${day}T16:30`),
  daylight_duration: [31000, 30900, 30800],
  precipitation_probability_max: [0, 10, 80],
  uv_index_max: [1, 1, 1],
  precipitation_sum: [0, 0, 5],
  wind_speed_10m_max: [4, 4, 4],
  wind_gusts_10m_max: [9, 9, 9],
}

function renderOverview(props: Partial<Parameters<typeof DaysOverview>[0]> = {}) {
  const onSelectDay = vi.fn()
  render(
    <DaysOverview
      forecast={forecast}
      unit="celsius"
      current={2}
      highSpread={null}
      selectedDayIndex={0}
      onSelectDay={onSelectDay}
      t={en}
      {...props}
    />,
  )
  return onSelectDay
}

describe('DaysOverview', () => {
  it('titles the card with the number of days', () => {
    renderOverview()
    expect(screen.getByRole('heading', { name: '3-day forecast' })).toBeTruthy()
  })

  it('reads each day with its weather, rain chance and range', () => {
    renderOverview()
    expect(screen.getByRole('button', { name: 'Today, Clear sky, -1° to 5°' })).toBeTruthy()
    expect(
      screen.getByRole('button', {
        name: 'Wed 25, Light rain, Chance of precipitation: 80%, -5° to 3°',
      }),
    ).toBeTruthy()
  })

  it('marks the selected day and picks another one', () => {
    const onSelectDay = renderOverview({ selectedDayIndex: 1 })
    expect(screen.getByRole('button', { name: /^Tue 24/ }).getAttribute('aria-current')).toBe(
      'true',
    )
    expect(screen.getByRole('button', { name: /^Today/ }).hasAttribute('aria-current')).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: /^Wed 25/ }))
    expect(onSelectDay).toHaveBeenCalledWith(2)
  })

  it('marks an uncertain high', () => {
    renderOverview({ highSpread: { [days[2]]: { low: -2, high: 9 } } })
    expect(screen.getByRole('button', { name: /-5° to about 3°$/ })).toBeTruthy()
    expect(screen.getByTitle(en.uncertain_hint).textContent).toBe('≈3°')
  })

  it('puts every day on one scale and today’s temperature on its bar', () => {
    const { container } = render(
      <DaysOverview
        forecast={forecast}
        unit="celsius"
        current={2}
        highSpread={null}
        selectedDayIndex={0}
        onSelectDay={() => {}}
        t={en}
      />,
    )
    const ranges = [...container.querySelectorAll<HTMLElement>('[class*="range"]')]
    // The scale goes from -5 to 5
    expect(ranges.map((range) => [range.style.left, range.style.width])).toEqual([
      ['40%', '60%'],
      ['30%', '60%'],
      ['0%', '80%'],
    ])
    const dots = container.querySelectorAll<HTMLElement>('[class*="dot"]')
    expect(dots).toHaveLength(1)
    expect(dots[0].style.left).toBe('50%')
  })
})
