import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { ClockContext } from '../../hooks/useTimeFormat'
import { en, uk } from '../../locales'
import type { AirQualityHourly } from '../../types'
import { AirQualityCard } from './AirQualityCard'

const pad = (n: number) => String(n).padStart(2, '0')
const time = Array.from(
  { length: 72 },
  (_, i) => `2026-08-${13 + Math.floor(i / 24)}T${pad(i % 24)}:00`,
)
/** `value` from one hour to another, counted from midnight today */
const series = (rest: number, value = rest, from = 0, to = 0) =>
  time.map((_, i) => (i >= from && i < to ? value : rest))

function renderCard(hourly: Partial<AirQualityHourly>, t: typeof en | typeof uk = uk) {
  const airQuality = {
    timezone: 'Europe/Kyiv',
    current: { european_aqi: 26, pm2_5: 2.8, pm10: 5 },
    hourly: {
      time,
      european_aqi: series(26),
      alder_pollen: series(0),
      birch_pollen: series(0),
      grass_pollen: series(0),
      mugwort_pollen: series(0),
      olive_pollen: series(0),
      ragweed_pollen: series(0),
      ...hourly,
    },
  }
  render(
    <ClockContext value={{ locale: t === uk ? 'uk' : 'en', hour12: t === en }}>
      <AirQualityCard airQuality={airQuality} t={t} />
    </ClockContext>,
  )
}

const getRows = (name: string = uk.air_forecast) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('listitem')
    .map((row) => row.textContent)

describe('AirQualityCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-08-13T14:10:00+03:00') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('has no hourly rows while the air is fair and pollen is low', () => {
    renderCard({ grass_pollen: series(2) })

    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.getByText('Пилок:').parentElement?.textContent).toBe(
      'Пилок: злакові трави — низький',
    )
  })

  it('says when the air and pollen are at their worst', () => {
    renderCard({
      european_aqi: series(26, 55, 18, 21),
      ragweed_pollen: series(8, 90, 31, 37),
      mugwort_pollen: series(0, 8, 30, 48),
      grass_pollen: series(2),
    })

    expect(getRows()).toEqual([
      'Повітря задовільна, помірна 18:00–21:00',
      'Пилок: амброзія помірний, високий 07:00–13:00',
      'Пилок: полин немає, помірний з 06:00',
    ])
    expect(screen.getByText('Інший пилок:').parentElement?.textContent).toBe(
      'Інший пилок: злакові трави — низький',
    )
  })

  it('names only the worst level when it is already here', () => {
    renderCard({
      ragweed_pollen: series(30),
      birch_pollen: time.map((_, i) => (i < 17 || i >= 31 ? 50 : 1)),
    })

    expect(getRows()).toEqual([
      'Пилок: амброзія високий всю добу',
      'Пилок: береза помірний до 17:00 і з 07:00',
    ])
  })

  it('uses the 12-hour clock', () => {
    renderCard({ ragweed_pollen: series(8, 90, 31, 37) }, en)

    expect(getRows(en.air_forecast)[0]).toMatch(/^Pollen: ragweed moderate, high 7\sAM–1\sPM$/)
  })
})
