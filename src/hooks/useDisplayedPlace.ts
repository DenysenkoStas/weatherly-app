import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Coords, GeoResult } from '../types'
import { parseLocationParams } from '../utils'
import type { LaunchAction } from '../utils'
import { useGeolocation } from './useGeolocation'
import { loadLastLocation, saveLastLocation } from './useLastLocation'

/** The place on screen: a picked city or the user's position */
export function useDisplayedPlace(launchAction: LaunchAction | null) {
  // On start: a city from the link, then the last viewed city, then geolocation
  const [initialLocation] = useState(
    () => parseLocationParams(window.location.search) ?? loadLastLocation(),
  )
  const { latitude, longitude, loading, denied, supported, request } = useGeolocation({
    auto: !initialLocation || launchAction === 'locate',
  })
  // null: the user's position
  const [selectedCoords, setSelectedCoords] = useState<Coords | null>(initialLocation)

  // The "My location" shortcut: the last city stays on screen until the position arrives,
  // like after the location button; a city picked meanwhile cancels it
  const [followLocation, setFollowLocation] = useState(
    launchAction === 'locate' && !!initialLocation,
  )

  const geoCoords = useMemo<Coords | null>(
    () => (latitude !== null && longitude !== null ? { lat: latitude, lon: longitude } : null),
    [latitude, longitude],
  )

  if (followLocation && !loading) {
    setFollowLocation(false)
    if (geoCoords) setSelectedCoords(null)
  }

  const coords = selectedCoords ?? geoCoords

  useEffect(() => {
    if (coords) saveLastLocation(coords)
  }, [coords])

  const showCity = useCallback((city: Pick<GeoResult, 'latitude' | 'longitude'>) => {
    setFollowLocation(false)
    setSelectedCoords({ lat: city.latitude, lon: city.longitude })
  }, [])

  const showLocation = useCallback(() => setSelectedCoords(null), [])

  // Keeps the current city on screen until the new position arrives
  const locate = useCallback(() => request(showLocation), [request, showLocation])

  return {
    coords,
    geoCoords,
    isViewingLocation: !selectedCoords && !!geoCoords,
    geolocation: { supported, denied, loading },
    showCity,
    showLocation,
    locate,
  }
}
