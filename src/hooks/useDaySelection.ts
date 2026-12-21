import { useCallback, useState } from 'react'
import type { Coords } from '../types'

/** The selected day of the forecast: today again for another place */
export function useDaySelection(coords: Coords | null, dayCount: number) {
  const place = coords ? `${coords.lat}:${coords.lon}` : ''
  const [selection, setSelection] = useState({ place: '', index: 0 })

  if (place !== selection.place) {
    setSelection({ place, index: 0 })
  }

  const selectDay = useCallback((index: number) => {
    setSelection((prev) => ({ ...prev, index }))
  }, [])

  // A refresh may bring fewer days than were on screen
  return { selectedDayIndex: Math.min(selection.index, dayCount - 1), selectDay }
}
