import { useLayoutEffect } from 'react'
import type { RefObject } from 'react'
import { getCurrentHourIndex } from '../../utils'
import type { HourlyEntry } from '../../utils'
import { HOUR_STEP } from './hourlyTrack'

interface TimelineScrollOptions {
  /** A new list of hours scrolls again */
  hours: HourlyEntry[]
  isToday: boolean
  timezone: string
  /** Cells of the best hours to be outside: the first one and the one after the last; -1 for none */
  outdoorStart: number
  outdoorEnd: number
}

/** Where the hours of a day start: the current one in the middle, or the best hours in sight */
export function useTimelineScroll(
  ref: RefObject<HTMLElement | null>,
  { hours, isToday, timezone, outdoorStart, outdoorEnd }: TimelineScrollOptions,
) {
  useLayoutEffect(() => {
    const container = ref.current
    if (!container) return

    if (!isToday) {
      // Other days start from midnight, unless the best hours would be out of sight
      const width = (outdoorEnd - outdoorStart) * HOUR_STEP
      const isHidden = outdoorEnd * HOUR_STEP > container.clientWidth
      container.scrollLeft = isHidden
        ? outdoorStart * HOUR_STEP - Math.max(0, (container.clientWidth - width) / 2)
        : 0
      return
    }

    // Read here, not a dependency: a new hour must not move the row the user has scrolled
    const index = getCurrentHourIndex(hours, timezone)
    const cell = container.querySelector<HTMLElement>(`[data-hour-index="${index}"]`)
    if (!cell) return

    const containerRect = container.getBoundingClientRect()
    const cellRect = cell.getBoundingClientRect()
    const target =
      container.scrollLeft +
      (cellRect.left - containerRect.left) -
      (container.clientWidth - cell.clientWidth) / 2

    container.scrollTo({ left: Math.max(0, target), behavior: 'auto' })
  }, [ref, hours, isToday, timezone, outdoorStart, outdoorEnd])
}
