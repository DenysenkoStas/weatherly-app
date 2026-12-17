import { useState, useCallback } from 'react'
import type { GeoResult, GeoResponse, Language } from '../types'
import { mergeCities, transliterate } from '../utils'
import { useLatestRequest } from './useLatestRequest'

const GEO_API = 'https://geocoding-api.open-meteo.com/v1/search'
const MAX_RESULTS = 5
// More than shown: the best of the two searches are picked
const REQUESTED_RESULTS = 10

/** Found places; null when the request failed */
async function fetchCities(
  name: string,
  language: Language,
  signal: AbortSignal,
): Promise<GeoResult[] | null> {
  const url = new URL(GEO_API)
  url.searchParams.set('name', name)
  url.searchParams.set('count', String(REQUESTED_RESULTS))
  url.searchParams.set('language', language)
  url.searchParams.set('format', 'json')

  const res = await fetch(url, { signal })
  if (!res.ok) return null
  const data: GeoResponse = await res.json()
  return data.results ?? []
}

interface UseGeocodingReturn {
  results: GeoResult[]
  loading: boolean
  error: string | null
  search: (query: string) => Promise<void>
  reset: () => void
}

export function useGeocoding(language: Language): UseGeocodingReturn {
  const [results, setResults] = useState<GeoResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A slower answer for an older query must not replace the newer results
  const { start, abort } = useLatestRequest()

  const search = useCallback(
    async (query: string) => {
      if (!query.trim()) return

      const signal = start()
      setLoading(true)
      setError(null)

      try {
        // Many places, mostly villages, have no Ukrainian name in the database, only a Latin one
        const latin = transliterate(query)
        const [byName, byLatin] = await Promise.all([
          fetchCities(query, language, signal),
          latin ? fetchCities(latin, language, signal) : [],
        ])
        if (signal.aborted) return
        if (!byName || !byLatin) {
          setError('fetch_failed')
          return
        }

        const found = latin ? mergeCities(query, latin, byName, byLatin) : byName
        const nextResults = found.slice(0, MAX_RESULTS)
        setResults(nextResults)
        if (nextResults.length === 0) setError('city_not_found')
      } catch {
        if (!signal.aborted) setError('fetch_failed')
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    },
    [language, start],
  )

  // Also drops the search still running, so its results don't reopen the list
  const reset = useCallback(() => {
    abort()
    setResults([])
    setError(null)
    setLoading(false)
  }, [abort])

  return { results, loading, error, search, reset }
}
