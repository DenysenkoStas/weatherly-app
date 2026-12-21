import { useEffect, useId } from 'react'
import { CityList } from '../CityList'
import type { GeoResult } from '../../types'
import { useSearchBox } from './useSearchBox'
import { useSearchShortcut } from './useSearchShortcut'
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
  const showEmptyState = !!searchError && !!searchErrorMessage && !loading
  const { wrapRef, inputRef, value, isBlank, options, isOpen, activeIndex, ...handlers } =
    useSearchBox({
      results,
      recentCities,
      hasMessage: loading || showEmptyState,
      onSearch,
      onReset,
      onSelect,
      onClearRecent,
    })

  useSearchShortcut(inputRef)

  // Only on mount: the prop never changes later
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus, inputRef])

  let status = ''
  if (isOpen && !isBlank && !loading) {
    if (results.length > 0) status = resultsMessage.replace('{n}', String(results.length))
    else if (showEmptyState) status = searchErrorMessage ?? ''
  }
  const activeOptionId =
    activeIndex >= 0 && options[activeIndex] ? `${listboxId}-option-${activeIndex}` : undefined

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.inputWrap}
        ref={wrapRef}
        onBlur={handlers.handleBlur}
        onKeyDown={handlers.handleEscape}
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
          aria-expanded={isOpen}
          aria-controls={isOpen && options.length > 0 ? listboxId : undefined}
          aria-activedescendant={isOpen ? activeOptionId : undefined}
          autoComplete="off"
          onChange={handlers.handleChange}
          onFocus={handlers.expand}
          onClick={handlers.expand}
          onKeyDown={handlers.handleKeyDown}
        />
        {loading && <span className={styles.spinner} aria-hidden="true" />}
        {isOpen && (
          <CityList
            listboxId={listboxId}
            results={options}
            activeIndex={activeIndex}
            onHighlight={handlers.highlight}
            onSelect={handlers.handleSelect}
            emptyMessage={!isBlank && showEmptyState ? searchErrorMessage : undefined}
            emptyMessageVariant={searchError === 'fetch_failed' ? 'error' : 'muted'}
            heading={
              isBlank
                ? {
                    title: recentLabel,
                    clearLabel: clearRecentLabel,
                    onClear: handlers.handleClearRecent,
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
