import { useEffect } from 'react'
import type { RefObject } from 'react'
import { isPageShortcut } from '../../utils'

/**
 * "/" from anywhere on the page focuses the field. The same key gives "." in the Ukrainian
 * layout, so the physical key counts too ("?" with Shift doesn't)
 */
export function useSearchShortcut(inputRef: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const slash = event.key === '/' || (event.code === 'Slash' && !event.shiftKey)
      if (!slash || !isPageShortcut(event)) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [inputRef])
}
