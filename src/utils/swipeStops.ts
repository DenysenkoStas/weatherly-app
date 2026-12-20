import type { FavoriteCity } from '../types'

export type SwipeStop =
  { kind: 'location'; id: 'location' } | { kind: 'favorite'; id: string; city: FavoriteCity }

/**
 * The places a swipe goes through: the device location first, then the favorites in their order.
 * A location that is a favorite already is not repeated: its favorite stands for it.
 */
export function getSwipeStops(locationId: string | null, favorites: FavoriteCity[]): SwipeStop[] {
  const stops: SwipeStop[] = favorites.map((city) => ({ kind: 'favorite', id: city.id, city }))
  const hasLocation = locationId !== null && !favorites.some((city) => city.id === locationId)
  return hasLocation ? [{ kind: 'location', id: 'location' }, ...stops] : stops
}

/** Where the city on screen is among the stops; -1 for a city from the search that is not a favorite */
export function getSwipeIndex(
  stops: SwipeStop[],
  isViewingLocation: boolean,
  currentFavoriteId: string | null,
): number {
  const location = isViewingLocation ? stops.findIndex((stop) => stop.kind === 'location') : -1
  return location !== -1 ? location : stops.findIndex((stop) => stop.id === currentFavoriteId)
}

/**
 * The stop a swipe leads to: the next one (1) or the previous one (-1), null past the ends.
 * From a city outside the stops the next is the first one and the previous the last.
 */
export function getSwipeTarget(stops: SwipeStop[], index: number, step: 1 | -1): number | null {
  if (stops.length === 0) return null
  if (index === -1) return step === 1 ? 0 : stops.length - 1
  const target = index + step
  return target >= 0 && target < stops.length ? target : null
}
