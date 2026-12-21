import { useState, useEffect, useRef, useCallback, useId } from 'react'
import { CityList } from '../CityList'
import type { GeoResult } from '../../types'
import { isPageShortcut } from '../../utils'
import a11y from '../../styles/a11y.module.scss'
import styles from './SearchBar.module.scss'

interface SearchBarProps {
  placeholder: string
  onSearch: (query: string) => void
  onReset: () => void
  results: GeoResult[]
  onSelect: (city: GeoResult) => void
  loading?: boolean
  searchError?: string | null
  searchErrorMessage?: string
  // Screen reader message with the number of results, `{n}` is replaced
  resultsMessage: string
  /** Offered while the field is empty */
  recentCities: GeoResult[]
  onClearRecent: () => void
  recentLabel: string
  clearRecentLabel: string
  /** Focus the field on mount (the "Search" PWA shortcut); the recent cities open with it */
  autoFocus?: boolean
}

export function SearchBar({
  placeholder,
  onSearch,
  onReset,
  results,
  onSelect,
  loading = false,
  searchError,
  searchErrorMessage,
  resultsMessage,
  recentCities,
  onClearRecent,
  recentLabel,
  clearRecentLabel,
  autoFocus = false,
}: SearchBarProps) {
  const inputId = useId()
  const listboxId = useId()
  const [value, setValue] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  // Opens on focus and typing, closes on a choice, Escape or leaving the field
  const [isExpanded, setIsExpanded] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputWrapRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const onSearchRef = useRef(onSearch)

  const showEmptyState = !!searchError && !!searchErrorMessage && !loading
  const isBlank = !value.trim()
  const options = isBlank ? recentCities : results
  const isDropdownOpen =
    isExpanded && (options.length > 0 || (!isBlank && (loading || showEmptyState)))
  let status = ''
  if (isDropdownOpen && !isBlank && !loading) {
    if (results.length > 0) status = resultsMessage.replace('{n}', String(results.length))
    else if (showEmptyState) status = searchErrorMessage ?? ''
  }
  const activeOptionId =
    activeIndex >= 0 && options[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined

  useEffect(() => {
    onSearchRef.current = onSearch
  }, [onSearch])

  // Only on mount: the prop never changes later
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  // "/" from anywhere on the page. The same key gives "." in the Ukrainian layout, so the
  // physical key counts too ("?" with Shift doesn't)
  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      const slash = event.key === '/' || (event.code === 'Slash' && !event.shiftKey)
      if (!slash || !isPageShortcut(event)) return
      event.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [])

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (!value.trim()) return

    timerRef.current = setTimeout(() => {
      onSearchRef.current(value.trim())
    }, 500)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [value])

  useEffect(() => {
    if (!isDropdownOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!inputWrapRef.current?.contains(event.target as Node)) {
        setIsExpanded(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [isDropdownOpen])

  const handleSelect = useCallback(
    (city: GeoResult) => {
      setIsExpanded(false)
      setActiveIndex(-1)
      setValue('')
      onReset()
      onSelect(city)
    },
    [onReset, onSelect],
  )

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value
    setValue(next)
    setActiveIndex(-1)
    setIsExpanded(true)

    if (!next.trim()) onReset()
  }

  const expand = () => setIsExpanded(true)

  const handleBlur = (event: React.FocusEvent) => {
    if (inputWrapRef.current?.contains(event.relatedTarget)) return
    setIsExpanded(false)
    setActiveIndex(-1)
  }

  const handleClearRecent = () => {
    setActiveIndex(-1)
    onClearRecent()
    // The focused button is about to disappear together with the list
    inputRef.current?.focus()
  }

  // Also from the button in the list: the focus goes back to the field
  const handleEscape = (event: React.KeyboardEvent) => {
    if (event.key !== 'Escape') return
    // Handled: the comparison closes on Escape only when nothing else does
    event.preventDefault()
    inputRef.current?.focus()
    setIsExpanded(false)
    setActiveIndex(-1)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isDropdownOpen && event.key === 'ArrowDown') {
      event.preventDefault()
      setIsExpanded(true)
      return
    }

    if (!isDropdownOpen || options.length === 0) return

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

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.inputWrap}
        ref={inputWrapRef}
        onBlur={handleBlur}
        onKeyDown={handleEscape}
      >
        <input
          ref={inputRef}
          id={inputId}
          name="city-search"
          className={`${styles.input}${loading ? ` ${styles.inputLoading}` : ''}`}
          type="text"
          role="combobox"
          value={value}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-busy={loading}
          aria-autocomplete="list"
          aria-keyshortcuts="/"
          aria-haspopup="listbox"
          aria-expanded={isDropdownOpen}
          aria-controls={isDropdownOpen && options.length > 0 ? listboxId : undefined}
          aria-activedescendant={isDropdownOpen ? activeOptionId : undefined}
          autoComplete="off"
          onChange={handleChange}
          onFocus={expand}
          onClick={expand}
          onKeyDown={handleKeyDown}
        />
        {loading && <span className={styles.spinner} aria-hidden="true" />}
        {isDropdownOpen && (
          <CityList
            listboxId={listboxId}
            results={options}
            activeIndex={activeIndex}
            onHighlight={setActiveIndex}
            onSelect={handleSelect}
            emptyMessage={!isBlank && showEmptyState ? searchErrorMessage : undefined}
            emptyMessageVariant={searchError === 'fetch_failed' ? 'error' : 'muted'}
            heading={
              isBlank
                ? {
                    title: recentLabel,
                    clearLabel: clearRecentLabel,
                    onClear: handleClearRecent,
                  }
                : undefined
            }
          />
        )}
      </div>
      <p className={a11y.visuallyHidden} role="status">
        {status}
      </p>
    </div>
  )
}
