import { useCallback, useEffect, useRef, useState } from 'react'
import type { Coords, GeoResult, Language, Units } from '../types'
import { parseCompareParam } from '../utils'
import { useCityName } from './useCityName'
import { useWeather } from './useWeather'

/** The button that opens the comparison: it gets the focus back */
export const COMPARE_BUTTON_ID = 'compare-open'

interface CompareState {
  /** null: the second city is being chosen */
  coords: Coords | null
  /**
   * Changed when the button the user pressed is gone (open, choose, remove), so the comparison
   * takes the focus; 0 for a change from elsewhere (a link, the search, a chip)
   */
  focusKey: number
}

interface UseCompareOptions {
  units: Units
  language: Language
  findPlaceName: (coords: Coords | null) => string | null
}

type Place = Pick<GeoResult, 'latitude' | 'longitude'>

const toCoords = (city: Place): Coords => ({ lat: city.latitude, lon: city.longitude })

/** The comparison mode and the second city's data */
export function useCompare({ units, language, findPlaceName }: UseCompareOptions) {
  // null: off
  const [state, setState] = useState<CompareState | null>(() => {
    const coords = parseCompareParam(window.location.search)
    return coords ? { coords, focusKey: 0 } : null
  })
  const isOpen = state !== null
  const coords = state?.coords ?? null

  const { weather, forecast, hourly, timezone, yesterday, loading, error, fetch } = useWeather()

  useEffect(() => {
    if (!coords) return
    void fetch(coords.lat, coords.lon, { units })
  }, [coords, units, fetch])

  const { name, retryName } = useCityName(coords, findPlaceName(coords), language)

  const refresh = useCallback(() => {
    if (!coords) return
    void fetch(coords.lat, coords.lon, { silent: true, units })
    retryName()
  }, [coords, units, fetch, retryName])

  const open = useCallback(() => setState({ coords: null, focusKey: 1 }), [])

  /** A city from outside the comparison: the search, a favorite chip */
  const setCity = useCallback(
    (city: Place) => setState({ coords: toCoords(city), focusKey: 0 }),
    [],
  )

  /** A city from the comparison's own list */
  const chooseCity = useCallback(
    (city: Place) =>
      setState((prev) => ({ coords: toCoords(city), focusKey: (prev?.focusKey ?? 0) + 1 })),
    [],
  )

  const removeCity = useCallback(
    () => setState((prev) => ({ coords: null, focusKey: (prev?.focusKey ?? 0) + 1 })),
    [],
  )

  // The focus goes back to the ⇄ button once it is rendered again: the city's card may still be
  // a skeleton (e.g. opened from a link with `vs`), and after Escape React renders after the next
  // animation frame. Not if the focus went somewhere else meanwhile
  const focusButtonRef = useRef(false)
  const close = useCallback(() => {
    focusButtonRef.current = true
    setState(null)
  }, [])
  useEffect(() => {
    // A render with the comparison still open (begun before the close) only waits
    if (!focusButtonRef.current || isOpen) return
    const button = document.getElementById(COMPARE_BUTTON_ID)
    if (document.activeElement && document.activeElement !== document.body) {
      focusButtonRef.current = false
    } else if (button) {
      focusButtonRef.current = false
      button.focus()
    }
  })

  // While another city loads, the previous one's data must not show
  const data = loading
    ? { name: null, weather: null, forecast: null, hourly: null, timezone: null, yesterday: null }
    : { name, weather, forecast, hourly, timezone, yesterday }

  return {
    isOpen,
    coords,
    name,
    city: coords && { ...data, error: !!error },
    focusKey: state?.focusKey ?? 0,
    open,
    close,
    setCity,
    chooseCity,
    removeCity,
    refresh,
  }
}
