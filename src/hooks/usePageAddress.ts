import { useEffect } from 'react'
import type { Coords } from '../types'
import { withCompareParam, withLocationParams, withoutLaunchAction } from '../utils'

/** Keeps the address bar shareable; replaceState, so city changes don't flood the history */
export function usePageAddress(coords: Coords | null, compareCoords: Coords | null) {
  useEffect(() => {
    const href = withCompareParam(
      withLocationParams(withoutLaunchAction(window.location.href), coords),
      compareCoords,
    )
    if (href !== window.location.href) {
      window.history.replaceState(window.history.state, '', href)
    }
  }, [coords, compareCoords])
}
