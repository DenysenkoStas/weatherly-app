import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GeoResult } from '../../types'
import { SearchBar } from './SearchBar'

const city = (id: number, name: string): GeoResult => ({
  id,
  name,
  country: 'Ukraine',
  country_code: 'UA',
  latitude: id,
  longitude: id,
})

const LVIV = city(1, 'Lviv')
const ODESA = city(2, 'Odesa')
const KYIV = city(3, 'Kyiv')

const onSelect = vi.fn()
const onClearRecent = vi.fn()

function renderSearch(recentCities = [LVIV, ODESA], autoFocus = false) {
  render(
    <SearchBar
      autoFocus={autoFocus}
      placeholder="Search"
      onSearch={vi.fn()}
      onReset={vi.fn()}
      results={[KYIV]}
      onSelect={onSelect}
      resultsMessage="Found: {n}"
      recentCities={recentCities}
      onClearRecent={onClearRecent}
      recentLabel="Recent"
      clearRecentLabel="Clear"
    />,
  )
  return screen.getByRole('combobox')
}

const optionNames = () => screen.queryAllByRole('option').map((option) => option.textContent)

describe('SearchBar recent cities', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows them only once the empty field is focused', () => {
    const input = renderSearch()
    expect(screen.queryByRole('listbox')).toBeNull()

    fireEvent.focus(input)
    expect(screen.getByRole('listbox', { name: 'Recent' })).toBeTruthy()
    expect(optionNames()).toEqual(['LvivUkraine', 'OdesaUkraine'])
  })

  it('gives way to the results while typing and comes back when the field is cleared', () => {
    const input = renderSearch()
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Ky' } })
    expect(optionNames()).toEqual(['KyivUkraine'])
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()

    fireEvent.change(input, { target: { value: '' } })
    expect(optionNames()).toEqual(['LvivUkraine', 'OdesaUkraine'])
  })

  it('is used from the keyboard: arrows, Enter, Escape', () => {
    const input = renderSearch()
    act(() => input.focus())
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onSelect).toHaveBeenCalledWith(ODESA)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('stays open while the focus moves to the clear button, closes when it leaves', () => {
    const input = renderSearch()
    act(() => input.focus())
    const clear = screen.getByRole('button', { name: 'Clear' })
    fireEvent.blur(input, { relatedTarget: clear })
    expect(screen.getByRole('listbox')).toBeTruthy()

    fireEvent.blur(clear, { relatedTarget: document.body })
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('returns the focus to the field after clearing', () => {
    const input = renderSearch()
    act(() => input.focus())
    const clear = screen.getByRole('button', { name: 'Clear' })
    act(() => clear.focus())
    fireEvent.click(clear)
    expect(onClearRecent).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(input)
  })

  it('opens with the field focused on mount for the "Search" shortcut', () => {
    const input = renderSearch([LVIV, ODESA], true)
    expect(document.activeElement).toBe(input)
    expect(optionNames()).toEqual(['LvivUkraine', 'OdesaUkraine'])
  })

  it('opens nothing when there are none', () => {
    const input = renderSearch([])
    fireEvent.focus(input)
    expect(input.getAttribute('aria-expanded')).toBe('false')
  })
})

describe('SearchBar shortcut', () => {
  it('focuses the field with "/" from the page', () => {
    const input = renderSearch()

    fireEvent.keyDown(document.body, { key: '/' })
    expect(document.activeElement).toBe(input)
  })

  it('takes the "/" key of the Ukrainian layout, which types "."', () => {
    const input = renderSearch()

    fireEvent.keyDown(document.body, { key: '.', code: 'Slash' })
    expect(document.activeElement).toBe(input)
  })

  it('leaves "?" and keys with Ctrl alone', () => {
    const input = renderSearch()

    fireEvent.keyDown(document.body, { key: '?', code: 'Slash', shiftKey: true })
    fireEvent.keyDown(document.body, { key: '/', ctrlKey: true })
    expect(document.activeElement).not.toBe(input)
  })
})
