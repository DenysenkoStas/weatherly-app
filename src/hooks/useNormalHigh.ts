import { useEffect, useState } from 'react'
import type { ArchiveResponse, Coords } from '../types'
import { getArchivePeriods, getNormalHigh } from '../utils'

const ARCHIVE_API = 'https://archive-api.open-meteo.com/v1/archive'

/**
 * Climate normal of the daily high for the place and date ("2026-12-17"), in °C.
 * Loads a whole month at once: the first answer for a place can take several seconds, the next
 * days then come from the service worker's copy. Extra information: null until loaded and on failure.
 */
export function useNormalHigh(coords: Coords | null, date: string | undefined): number | null {
  const [loaded, setLoaded] = useState<{ key: string; archive: ArchiveResponse[] } | null>(null)
  // Rounded like the page link, so a city from search and from its link share the saved copy
  const key =
    coords && date
      ? [coords.lat.toFixed(2), coords.lon.toFixed(2), date.slice(0, 7)].join(';')
      : null

  useEffect(() => {
    if (!key) return
    const [lat, lon, month] = key.split(';')
    const periods = getArchivePeriods(month)

    // Only the needed weeks of each year: the place is repeated, each time with its own dates
    const url = new URL(ARCHIVE_API)
    url.searchParams.set('latitude', periods.map(() => lat).join(','))
    url.searchParams.set('longitude', periods.map(() => lon).join(','))
    url.searchParams.set('start_date', periods.map(({ start }) => start).join(','))
    url.searchParams.set('end_date', periods.map(({ end }) => end).join(','))
    url.searchParams.set('daily', 'temperature_2m_max')
    // One model for all years; the default mix is several degrees too cold on some coasts
    url.searchParams.set('models', 'era5')
    url.searchParams.set('timezone', 'auto')

    const controller = new AbortController()
    globalThis
      .fetch(url, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((archive: ArchiveResponse[]) => {
        if (!controller.signal.aborted) setLoaded({ key, archive })
      })
      .catch(() => {
        // Replaced by a newer request, offline or an API error: no comparison, nothing to report
      })

    return () => controller.abort()
  }, [key])

  // The previous city's normal is not shown for the new one
  return loaded && date && loaded.key === key ? getNormalHigh(loaded.archive, date) : null
}
