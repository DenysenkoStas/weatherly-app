import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useCityName } from './useCityName'

const place = { lat: 49.58925, lon: 34.55367 }

// The time of the previous request is kept between tests: each one starts a minute later
let now = Date.UTC(2026, 11, 21, 12)

const answer = (address: object) => Promise.resolve({ ok: true, json: async () => ({ address }) })

describe('useCityName', () => {
  beforeEach(() => {
    now += 60_000
    vi.useFakeTimers({ now })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the coordinates of a place without a name', async () => {
    vi.stubGlobal('fetch', () => answer({ country: 'Україна' }))
    const { result } = renderHook(() => useCityName(place, null, 'uk'))
    expect(result.current.name).toBeNull()

    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(result.current.name).toBe('49.59, 34.55')
  })

  it('shows the coordinates while a slow name is on its way', async () => {
    let respond: (value: unknown) => void = () => {}
    vi.stubGlobal('fetch', () => new Promise((resolve) => (respond = resolve)))
    const { result } = renderHook(() => useCityName(place, null, 'uk'))

    await act(() => vi.advanceTimersByTimeAsync(4999))
    expect(result.current.name).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(result.current.name).toBe('49.59, 34.55')

    await act(async () => {
      respond(await answer({ city: 'Полтава' }))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(result.current.name).toBe('Полтава')
  })

  it('asks again only for a name that did not come', async () => {
    const fetchMock = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')))
    vi.stubGlobal('fetch', fetchMock)
    const { result } = renderHook(() => useCityName(place, null, 'uk'))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(result.current.name).toBe('49.59, 34.55')

    vi.stubGlobal(
      'fetch',
      fetchMock.mockImplementation(() => answer({ city: 'Полтава' }) as never),
    )
    act(() => result.current.retryName())
    expect(result.current.name).toBe('49.59, 34.55')
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(result.current.name).toBe('Полтава')

    act(() => result.current.retryName())
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
