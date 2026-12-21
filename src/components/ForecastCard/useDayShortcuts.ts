import { useEffect } from 'react'
import { isPageShortcut } from '../../utils'

/**
 * ← → with nothing focused (after a click on the page): the previous or the next day.
 * Focused tabs, radios and the scrollable hours keep their own arrow keys
 */
export function useDayShortcuts(
  selectedDayIndex: number,
  dayCount: number,
  onSelectDay: (index: number) => void,
) {
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (!step || event.shiftKey || event.target !== document.body || !isPageShortcut(event)) {
        return
      }
      const next = selectedDayIndex + step
      if (next < 0 || next >= dayCount) return
      event.preventDefault()
      onSelectDay(next)
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [selectedDayIndex, dayCount, onSelectDay])
}
