import { useEffect, useId, useRef, useState } from 'react'
import type { FavoriteCity, Translations, Units } from '../../types'
import { isPageShortcut } from '../../utils'
import type { CompareTimeMode } from '../../utils'
import { CityColumn } from './CityColumn'
import { CityPicker } from './CityPicker'
import { CompareRows } from './CompareRows'
import { DaysCompare } from './DaysCompare'
import { HourlyChart } from './HourlyChart'
import { isReady } from './compareCity'
import type { CompareCity } from './compareCity'
import shared from './shared.module.scss'
import styles from './CompareView.module.scss'

interface CompareViewProps {
  first: CompareCity
  /** null while the second city is being chosen */
  second: CompareCity | null
  units: Units
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  onClose: () => void
  /** Asks again for the weather that failed to load */
  onRetry: () => void
  onRemoveSecond: () => void
  choices: FavoriteCity[]
  onChoose: (city: FavoriteCity) => void
  /** A new value above 0 moves the focus here: the button pressed is gone (open, choose, remove) */
  focusKey?: number
  t: Translations
}

export function CompareView({
  first,
  second,
  units,
  selectedDayIndex,
  onSelectDay,
  onClose,
  onRetry,
  onRemoveSecond,
  choices,
  onChoose,
  focusKey = 0,
  t,
}: CompareViewProps) {
  const titleId = useId()
  // Kept while the comparison is open, also when the day or the second city changes
  const [timeMode, setTimeMode] = useState<CompareTimeMode>('local')
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (focusKey > 0) sectionRef.current?.focus({ preventScroll: true })
  }, [focusKey])

  // Escape closes the comparison, unless it is closing something else: the search list, the
  // settings menu (both prevent the default) or the About window, or the focus is in a field
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isPageShortcut(event)) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const tempUnit = t.temp_units[units.temperature]
  const ready = isReady(first) && isReady(second)

  return (
    <div className={styles.compare}>
      <section
        ref={sectionRef}
        tabIndex={-1}
        className={`${shared.card} ${styles.now}`}
        aria-labelledby={titleId}
      >
        <div className={styles.head}>
          <h2 id={titleId} className={shared.title}>
            {t.compare.title} · {t.compare.now}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label={t.compare.close}
            title={t.compare.close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className={styles.columns}>
          <CityColumn city={first} side="a" tempUnit={tempUnit} onRetry={onRetry} t={t} />
          {second ? (
            <CityColumn
              city={second}
              side="b"
              tempUnit={tempUnit}
              onRetry={onRetry}
              onRemove={onRemoveSecond}
              t={t}
            />
          ) : (
            <CityPicker choices={choices} onChoose={onChoose} t={t} />
          )}
        </div>
        {ready && (
          <CompareRows
            first={first}
            second={second}
            tempUnit={tempUnit}
            windUnit={t.wind_units[units.wind]}
            t={t}
          />
        )}
      </section>

      {ready && (
        <HourlyChart
          first={first}
          second={second}
          date={first.forecast.time[selectedDayIndex]}
          isToday={selectedDayIndex === 0}
          timeMode={timeMode}
          onTimeModeChange={setTimeMode}
          t={t}
        />
      )}

      {ready && (
        <DaysCompare
          first={first}
          second={second}
          selectedDayIndex={selectedDayIndex}
          onSelectDay={onSelectDay}
          t={t}
        />
      )}
    </div>
  )
}
