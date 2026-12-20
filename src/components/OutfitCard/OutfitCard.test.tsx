import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { en, uk } from '../../locales'
import type { Outfit } from '../../utils'
import { OutfitCard } from './OutfitCard'
import { formatOutfitSummary } from './outfitText'

const DATE = '2026-12-21'

const outfit: Outfit = {
  level: 'warm',
  hasEvening: true,
  parts: [
    { part: 'day', start: `${DATE}T14:00`, end: `${DATE}T18:00`, low: 22, high: 26, level: 'warm' },
    {
      part: 'evening',
      start: `${DATE}T18:00`,
      end: `${DATE}T22:00`,
      low: 19,
      high: 19,
      level: 'warm',
    },
  ],
  extras: [
    { kind: 'umbrella', start: `${DATE}T10:00`, end: `${DATE}T15:00`, peak: null },
    { kind: 'hood', start: `${DATE}T14:00`, end: `${DATE}T16:00`, peak: 15 },
    { kind: 'sun_protection', start: `${DATE}T12:00`, end: `${DATE}T15:00`, peak: 7 },
  ],
}

const t = { ...en, wind_unit: 'm/s' }

describe('OutfitCard', () => {
  it('names the day and tells each part of it', () => {
    render(<OutfitCard outfit={outfit} date={DATE} isToday={false} t={t} />)

    expect(screen.getByRole('region', { name: 'What to wear · Monday 21 December' })).toBeTruthy()
    const [day, evening] = within(screen.getAllByRole('list')[0]).getAllByRole('listitem')
    expect(day.textContent).toBe('Afternoon14:00–18:00, feels like 22°…26°T-shirt')
    expect(evening.textContent).toBe('Evening18:00–22:00, feels like 19°T-shirt and a sweater')
  })

  it('lists what to take, with the hours', () => {
    render(<OutfitCard outfit={outfit} date={DATE} isToday t={t} />)

    expect(screen.getByRole('region', { name: 'What to wear · Today' })).toBeTruthy()
    expect(screen.getByText("Don't forget")).toBeTruthy()
    expect(screen.getByText('Umbrella — rain 10:00–15:00')).toBeTruthy()
    expect(screen.getByText('Hooded jacket — gusts up to 15 m/s 14:00–16:00')).toBeTruthy()
    expect(screen.getByText('Sunglasses and sunscreen — UV up to 7 at 12:00–15:00')).toBeTruthy()
  })

  it('has no list of things without any', () => {
    render(<OutfitCard outfit={{ ...outfit, extras: [] }} date={DATE} isToday t={t} />)
    expect(screen.queryByText("Don't forget")).toBeNull()
  })
})

describe('formatOutfitSummary', () => {
  it('adds a sweater for a warm evening and the things to take', () => {
    expect(formatOutfitSummary(outfit, t)).toBe(
      'T-shirt, a sweater for the evening, umbrella, hooded jacket, sunglasses and sunscreen',
    )
    expect(
      formatOutfitSummary(
        { ...outfit, hasEvening: false, extras: [] },
        { ...uk, wind_unit: 'м/с' },
      ),
    ).toBe('Футболка')
    expect(
      formatOutfitSummary(
        { ...outfit, level: 'freezing', extras: [outfit.extras[0]] },
        { ...uk, wind_unit: 'м/с' },
      ),
    ).toBe('Тепла куртка, шапка й рукавички, парасолька')
  })
})
