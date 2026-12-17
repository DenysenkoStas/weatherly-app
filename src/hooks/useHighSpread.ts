import { useEffect, useState } from 'react'
import type { Coords, EnsembleResponse } from '../types'
import { getHighSpread } from '../utils'
import type { HighSpread } from '../utils'

const ENSEMBLE_API = 'https://ensemble-api.open-meteo.com/v1/ensemble'
// The ensemble runs every 6 hours: a refresh of the forecast within this time keeps the answer
const MAX_AGE_MS = 3 * 60 * 60 * 1000

/**
 * How far apart the 51 runs of the ECMWF ensemble put the daily highs of the place (°C), to tell
 * the uncertain days. `updatedAt` is the time of the forecast on screen: nothing is asked before
 * it loads. Extra information: null until loaded and on failure.
 */
export function useHighSpread(coords: Coords | null, updatedAt: Date | null): HighSpread | null {
  const [loaded, setLoaded] = useState<{ place: string; spread: HighSpread } | null>(null)
  // Rounded like the page link, so a city from search and from its link share the saved copy
  const place = coords ? `${coords.lat.toFixed(2)},${coords.lon.toFixed(2)}` : null
  const period = updatedAt && Math.floor(updatedAt.getTime() / MAX_AGE_MS)

  useEffect(() => {
    if (!place || period === null) return
    const [lat, lon] = place.split(',')

    const url = new URL(ENSEMBLE_API)
    url.searchParams.set('latitude', lat)
    url.searchParams.set('longitude', lon)
    url.searchParams.set('daily', 'temperature_2m_max')
    url.searchParams.set('models', 'ecmwf_ifs025')
    url.searchParams.set('timezone', 'auto')
    url.searchParams.set('forecast_days', '16')

    const controller = new AbortController()
    globalThis
      .fetch(url, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data: EnsembleResponse) => {
        if (!controller.signal.aborted) setLoaded({ place, spread: getHighSpread(data) })
      })
      .catch(() => {
        // Replaced by a newer request, offline or an API error: no marks, nothing to report
      })

    return () => controller.abort()
  }, [place, period])

  // The previous city's spread is not shown for the new one
  return loaded?.place === place ? loaded.spread : null
}
