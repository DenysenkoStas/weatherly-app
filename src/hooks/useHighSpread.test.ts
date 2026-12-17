import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useHighSpread } from './useHighSpread'

const poltava = { lat: 49.58925, lon: 34.55367 }
const kyiv = { lat: 50.45466, lon: 30.5238 }
const updatedAt = new Date('2026-12-17T12:10:00Z')

const ensemble = (high: number) =>
  new Response(JSON.stringify({ daily: { time: ['2026-12-17'], temperature_2m_max: [high] } }))
const spreadOf = (high: number) => ({ '2026-12-17': { low: high, high } })

describe('useHighSpread', () => {
  it('asks once the forecast is loaded, and again only hours later', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(ensemble(2)))
    vi.stubGlobal('fetch', fetchMock)
    const { result, rerender } = renderHook(
      ({ at }: { at: Date | null }) => useHighSpread(poltava, at),
      { initialProps: { at: null as Date | null } },
    )
    expect(fetchMock).not.toHaveBeenCalled()

    rerender({ at: updatedAt })
    await waitFor(() => expect(result.current).toEqual(spreadOf(2)))
    const { searchParams } = new URL(String(fetchMock.mock.calls[0][0]))
    expect(searchParams.get('latitude')).toBe('49.59')
    expect(searchParams.get('models')).toBe('ecmwf_ifs025')

    rerender({ at: new Date('2026-12-17T12:40:00Z') })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // The old answer stays until the new one arrives
    fetchMock.mockImplementation(() => Promise.resolve(ensemble(5)))
    rerender({ at: new Date('2026-12-17T16:00:00Z') })
    expect(result.current).toEqual(spreadOf(2))
    await waitFor(() => expect(result.current).toEqual(spreadOf(5)))
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('drops a slow answer for the previous city', async () => {
    const answers: ((response: Response) => void)[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => new Promise((resolve) => answers.push(resolve))),
    )
    const { result, rerender } = renderHook(({ coords }) => useHighSpread(coords, updatedAt), {
      initialProps: { coords: poltava },
    })

    rerender({ coords: kyiv })
    await act(async () => answers[1](ensemble(2)))
    await act(async () => answers[0](ensemble(-9)))

    expect(result.current).toEqual(spreadOf(2))
  })

  it('stays empty when the request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => Promise.resolve(new Response('', { status: 429 }))),
    )

    const { result } = renderHook(() => useHighSpread(poltava, updatedAt))
    await act(async () => {})

    expect(result.current).toBeNull()
  })
})
