import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ClockContext } from '../../hooks/useTimeFormat'
import { en, uk } from '../../locales'
import type { WeatherAlert } from '../../utils'
import { WeatherAlerts } from './WeatherAlerts'

const at = (hour: string, day: number) => ({ time: `2026-12-${17 + day}T${hour}:00`, day })

function getLine(alert: WeatherAlert, t: typeof en | typeof uk = uk, hour12 = false) {
  render(
    <ClockContext value={{ locale: t === uk ? 'uk' : 'en', hour12 }}>
      <WeatherAlerts alerts={[alert]} t={{ ...t, wind_unit: t.wind_units.ms }} />
    </ClockContext>,
  )
  return screen.getByRole('listitem').textContent
}

describe('WeatherAlerts', () => {
  it('names the strongest gust and the time', () => {
    const alert = { kind: 'gusts', start: at('11', 1), end: at('17', 1), gusts: 18.4 } as const
    expect(getLine(alert)).toBe('Пориви до 18 м/с завтра 11:00–17:00')
  })

  it('uses the 12-hour clock', () => {
    const alert = { kind: 'ice', start: at('19', 0), end: at('23', 0) } as const
    expect(getLine(alert, en, true)).toMatch(/^Icy roads today 7\sPM–11\sPM$/)
  })

  it.each([
    [null, at('17', 0), 'Гроза до 17:00'],
    [null, at('05', 1), 'Гроза до 05:00 завтра'],
    [at('22', 0), null, 'Гроза сьогодні з 22:00'],
    [null, null, 'Гроза найближчі дві доби'],
  ])('writes an open time (%#)', (start, end, line) => {
    expect(getLine({ kind: 'thunderstorm', start, end })).toBe(line)
  })
})
