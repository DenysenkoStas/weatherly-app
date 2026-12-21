import { useCallback, useEffect, useRef } from 'react'
import type { Coords, Units } from '../types'
import { useAirQuality } from './useAirQuality'
import { useHighSpread } from './useHighSpread'
import { useNormalHigh } from './useNormalHigh'
import { useRefreshWhenStale } from './useRefreshWhenStale'
import { useWeather } from './useWeather'

/**
 * All the data of the place on screen: loaded for a new place, asked again for new units, when it
 * gets old and when the network is back. `onRefresh` runs with every refresh of the same place
 */
export function useCityWeather(coords: Coords | null, units: Units, onRefresh: () => void) {
  const report = useWeather()
  const { fetch: fetchWeather, loading, updatedAt, fromCache, error } = report
  const { airQuality, loading: loadingAirQuality, fetch: fetchAirQuality } = useAirQuality()

  // Units the weather was last requested in: a city change reads them without refetching on unit changes
  const unitsRef = useRef(units)

  // New units: refetch the same place in the background, the open-meteo API converts for us
  useEffect(() => {
    if (unitsRef.current === units) return
    unitsRef.current = units
    if (!coords) return
    // While a new city is still loading, keep its skeleton instead of the previous city's data
    void fetchWeather(coords.lat, coords.lon, { silent: !loading, units })
  }, [units, coords, loading, fetchWeather])

  useEffect(() => {
    if (!coords) return
    void fetchWeather(coords.lat, coords.lon, { units: unitsRef.current })
    void fetchAirQuality(coords.lat, coords.lon)
  }, [coords, fetchWeather, fetchAirQuality])

  // Same place: keep the data on screen and refresh in the background
  const refresh = useCallback(() => {
    if (!coords || loading) return
    void fetchWeather(coords.lat, coords.lon, { silent: true, units })
    void fetchAirQuality(coords.lat, coords.lon, { silent: true })
    onRefresh()
  }, [coords, loading, units, fetchWeather, fetchAirQuality, onRefresh])

  useRefreshWhenStale(updatedAt, refresh)

  // Showing the offline copy or an error: refresh as soon as the network is back
  useEffect(() => {
    if (!fromCache && !error) return
    window.addEventListener('online', refresh)
    return () => window.removeEventListener('online', refresh)
  }, [fromCache, error, refresh])

  // After the effects above: the forecast itself is requested first
  const normalHigh = useNormalHigh(coords, report.forecast?.time[0])
  const highSpread = useHighSpread(coords, updatedAt)

  return { report, airQuality, loadingAirQuality, normalHigh, highSpread, refresh }
}
