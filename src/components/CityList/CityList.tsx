import type { GeoResult } from '../../types'
import styles from './CityList.module.scss'

interface CityListProps {
  listboxId: string
  results: GeoResult[]
  activeIndex: number
  onSelect: (city: GeoResult) => void
  onHighlight: (index: number) => void
  emptyMessage?: string
  emptyMessageVariant?: 'muted' | 'error'
  /** Title above the list, with a button that clears it */
  heading?: { title: string; clearLabel: string; onClear: () => void }
}

export type { CityListProps }

export function CityList({
  listboxId,
  results,
  activeIndex,
  onSelect,
  onHighlight,
  emptyMessage,
  emptyMessageVariant = 'muted',
  heading,
}: CityListProps) {
  if (results.length === 0 && !emptyMessage) return null

  if (results.length === 0 && emptyMessage) {
    return (
      <div className={styles.list}>
        <p className={emptyMessageVariant === 'error' ? styles.emptyError : styles.emptyMuted}>
          {emptyMessage}
        </p>
      </div>
    )
  }

  const headingId = `${listboxId}-heading`

  return (
    <div className={styles.list}>
      {heading && (
        <div className={styles.heading}>
          <span id={headingId}>{heading.title}</span>
          <button
            type="button"
            className={styles.clear}
            aria-describedby={headingId}
            // Keeps the focus in the field: losing it would close the list before the click
            onMouseDown={(event) => event.preventDefault()}
            onClick={heading.onClear}
          >
            {heading.clearLabel}
          </button>
        </div>
      )}
      <ul
        id={listboxId}
        className={styles.options}
        role="listbox"
        aria-labelledby={heading && headingId}
      >
        {results.map((city, index) => (
          <li
            key={city.id}
            id={`${listboxId}-option-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            className={`${styles.item}${index === activeIndex ? ` ${styles.itemActive}` : ''}`}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onHighlight(index)}
            onClick={() => onSelect(city)}
          >
            <span className={styles.name}>{city.name}</span>
            <span className={styles.meta}>
              {city.admin1 ? `${city.admin1}, ` : ''}
              {city.country}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
