import { useCallback, useMemo } from 'react'
import type { RefObject } from 'react'
import type { FavoriteCity } from '../types'
import { getSwipeIndex, getSwipeStops, getSwipeTarget } from '../utils/swipeStops'
import { useMediaQuery } from './useMediaQuery'
import { useSwipe } from './useSwipe'
import type { SwipeStep } from './useSwipe'

const MOBILE_QUERY = '(max-width: 1079px)'

interface UseCitySwipeOptions {
  enabled: boolean
  animate: boolean
  favorites: FavoriteCity[]
  /** The user's position, if known */
  locationId: string | null
  isViewingLocation: boolean
  /** The place on screen */
  currentId: string | null
  onSelectLocation: () => void
  onSelectFavorite: (city: FavoriteCity) => void
}

/** Mobile: a swipe on the current weather goes through the location and the favorites */
export function useCitySwipe(
  ref: RefObject<HTMLElement | null>,
  {
    enabled,
    animate,
    favorites,
    locationId,
    isViewingLocation,
    currentId,
    onSelectLocation,
    onSelectFavorite,
  }: UseCitySwipeOptions,
) {
  const stops = useMemo(() => getSwipeStops(locationId, favorites), [locationId, favorites])
  const index = getSwipeIndex(stops, isViewingLocation, currentId)
  const isMobileLayout = useMediaQuery(MOBILE_QUERY)

  const canSwipe = useCallback(
    (step: SwipeStep) => getSwipeTarget(stops, index, step) !== null,
    [stops, index],
  )

  const handleSwipe = useCallback(
    (step: SwipeStep) => {
      const target = getSwipeTarget(stops, index, step)
      if (target === null) return
      const stop = stops[target]
      if (stop.kind === 'location') onSelectLocation()
      else onSelectFavorite(stop.city)
    },
    [stops, index, onSelectLocation, onSelectFavorite],
  )

  useSwipe(ref, {
    enabled: enabled && isMobileLayout && stops.length > 0,
    animate,
    canSwipe,
    onSwipe: handleSwipe,
  })

  return { stops, index }
}
