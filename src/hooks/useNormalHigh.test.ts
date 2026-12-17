import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useNormalHigh } from './useNormalHigh'

const poltava = { lat: 49.58925, lon: 34.55367 }
const kyiv = { lat: 50.45466, lon: 30.5238 }

const archive = (high: number) =>
  new Response(
    JSON.stringify(
      Array.from({ length: 30 }, () => ({
        daily: { temperature_2m_max: Array<number>(45).fill(high) },
      })),
    ),
  )

describe('useNormalHigh', () => {
  it('asks for the same weeks of 30 years in one request', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(archive(-1)))
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useNormalHigh(poltava, '2026-12-17'))

    await waitFor(() => expect(result.current).toBe(-1))
    const { searchParams } = new URL(String(fetchMock.mock.calls[0][0]))
    expect(searchParams.get('latitude')?.split(',')).toEqual(Array(30).fill('49.59'))
    expect(searchParams.get('start_date')).toMatch(/^1991-11-24,1992-11-24,/)
    expect(searchParams.get('end_date')).toMatch(/,2021-01-07$/)
    expect(searchParams.get('models')).toBe('era5')
  })

  it('waits for the date and asks once per month', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(archive(-1)))
    vi.stubGlobal('fetch', fetchMock)
    const { result, rerender } = renderHook(
      ({ date }: { date?: string }) => useNormalHigh(poltava, date),
      { initialProps: {} },
    )
    expect(fetchMock).not.toHaveBeenCalled()

    rerender({ date: '2026-12-30' })
    await waitFor(() => expect(result.current).toBe(-1))
    rerender({ date: '2026-12-31' })
    expect(result.current).toBe(-1)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    rerender({ date: '2027-01-01' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    await waitFor(() => expect(result.current).toBe(-1))
  })

  it('drops a slow answer for the previous city', async () => {
    const answers: ((response: Response) => void)[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => new Promise((resolve) => answers.push(resolve))),
    )
    const { result, rerender } = renderHook(({ coords }) => useNormalHigh(coords, '2026-12-17'), {
      initialProps: { coords: poltava },
    })

    rerender({ coords: kyiv })
    await act(async () => answers[1](archive(2)))
    await act(async () => answers[0](archive(-9)))

    expect(result.current).toBe(2)
  })

  it('stays empty when the request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => Promise.resolve(new Response('', { status: 429 }))),
    )

    const { result } = renderHook(() => useNormalHigh(poltava, '2026-12-17'))
    await act(async () => {})

    expect(result.current).toBeNull()
  })
})
