import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FocusEvent, KeyboardEvent } from 'react'
import type { GeoResult } from '../../types'

const SEARCH_DELAY_MS = 500

interface UseSearchBoxOptions {
  results: GeoResult[]
  /** Offered while the field is empty */
  recentCities: GeoResult[]
  /** The list opens without cities too: they are loading, or there is a message instead */
  hasMessage: boolean
  onSearch: (query: string) => void
  onReset: () => void
  onSelect: (city: GeoResult) => void
  onClearRecent: () => void
}

/** The text of the field, the list under it (open or not, the active city) and the keyboard */
export function useSearchBox({
  results,
  recentCities,
  hasMessage,
  onSearch,
  onReset,
  onSelect,
  onClearRecent,
}: UseSearchBoxOptions) {
  const [value, setValue] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  // Opens on focus and typing, closes on a choice, Escape or leaving the field
  const [isExpanded, setIsExpanded] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const onSearchRef = useRef(onSearch)

  const isBlank = !value.trim()
  const options = isBlank ? recentCities : results
  const isOpen = isExpanded && (options.length > 0 || (!isBlank && hasMessage))

  useEffect(() => {
    onSearchRef.current = onSearch
  }, [onSearch])

  // Searches once the typing pauses
  useEffect(() => {
    const query = value.trim()
    if (!query) return
    const timer = setTimeout(() => onSearchRef.current(query), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [value])

  useEffect(() => {
    if (!isOpen) return
    const handleMouseDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setIsExpanded(false)
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [isOpen])

  const expand = () => setIsExpanded(true)

  const collapse = useCallback(() => {
    setIsExpanded(false)
    setActiveIndex(-1)
  }, [])

  const handleSelect = useCallback(
    (city: GeoResult) => {
      collapse()
      setValue('')
      onReset()
      onSelect(city)
    },
    [collapse, onReset, onSelect],
  )

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value
    setValue(next)
    setActiveIndex(-1)
    expand()

    if (!next.trim()) onReset()
  }

  const handleBlur = (event: FocusEvent) => {
    if (!wrapRef.current?.contains(event.relatedTarget)) collapse()
  }

  const handleClearRecent = () => {
    setActiveIndex(-1)
    onClearRecent()
    // The focused button is about to disappear together with the list
    inputRef.current?.focus()
  }

  // Also from the button in the list: the focus goes back to the field
  const handleEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // Handled: the comparison closes on Escape only when nothing else does
    event.preventDefault()
    inputRef.current?.focus()
    collapse()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && event.key === 'ArrowDown') {
      event.preventDefault()
      expand()
      return
    }

    if (!isOpen || options.length === 0) return

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((index) => (index < options.length - 1 ? index + 1 : 0))
        break
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((index) => (index > 0 ? index - 1 : options.length - 1))
        break
      case 'Enter':
        if (activeIndex >= 0) {
          event.preventDefault()
          handleSelect(options[activeIndex])
        }
        break
    }
  }

  return {
    wrapRef,
    inputRef,
    value,
    isBlank,
    /** The cities in the list: found, or recent while the field is empty */
    options,
    isOpen,
    activeIndex,
    highlight: setActiveIndex,
    expand,
    handleSelect,
    handleChange,
    handleBlur,
    handleClearRecent,
    handleEscape,
    handleKeyDown,
  }
}
