import { useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { WeatherDaily } from '../../types'
import { formatShortDay, getWeatherLabel } from '../../utils'
import type { HighRange } from '../../utils'
import { getWeatherIcon } from '../../utils/wmoIcons'
import { useHorizontalScroll } from '../../hooks/useHorizontalScroll'
import { MeteoIcon } from '../MeteoIcon'
import { useDayShortcuts } from './useDayShortcuts'
import a11y from '../../styles/a11y.module.scss'
import styles from './DayTabs.module.scss'

// Keep in sync with the edge-fade size: a selected day under the fade scrolls out of it
const DAY_PICKER_FADE = 24

export interface DayTabsTranslations {
  days: readonly string[]
  today: string
  temp_unit: string
  forecast_days: string
  precipitation_chance: string
  approximately: string
  uncertain_hint: string
  weather: Record<number, string>
  weather_unknown: string
}

interface DayTabsProps {
  forecast: WeatherDaily
  /** The range of the high for the days the models disagree about, null for the others */
  uncertainHighs: (HighRange | null)[]
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  t: DayTabsTranslations
}

/** The days of the forecast as tabs for the hours below */
export function DayTabs({
  forecast,
  uncertainHighs,
  selectedDayIndex,
  onSelectDay,
  t,
}: DayTabsProps) {
  const dayPickerRef = useRef<HTMLDivElement>(null)
  const dayPickerOverflow = useHorizontalScroll(dayPickerRef, forecast.time.length)
  useDayShortcuts(selectedDayIndex, forecast.time.length, onSelectDay)

  // Two weeks of days don't fit: bring the selected one fully into view, clear of the edge fade
  useLayoutEffect(() => {
    const picker = dayPickerRef.current
    const tab = picker?.querySelector<HTMLElement>(`[data-day-index="${selectedDayIndex}"]`)
    if (!picker || !tab) return

    const pickerRect = picker.getBoundingClientRect()
    const tabRect = tab.getBoundingClientRect()
    const hiddenStart = pickerRect.left + DAY_PICKER_FADE - tabRect.left
    const hiddenEnd = tabRect.right - (pickerRect.right - DAY_PICKER_FADE)
    if (hiddenStart > 0) picker.scrollLeft -= hiddenStart
    else if (hiddenEnd > 0) picker.scrollLeft += hiddenEnd
  }, [selectedDayIndex])

  // Tabs pattern: one Tab stop for the whole row, arrows and Home/End pick the day
  const handleDayKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const last = forecast.time.length - 1
    const next = {
      ArrowLeft: selectedDayIndex > 0 ? selectedDayIndex - 1 : last,
      ArrowRight: selectedDayIndex < last ? selectedDayIndex + 1 : 0,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onSelectDay(next)
    dayPickerRef.current?.querySelector<HTMLButtonElement>(`[data-day-index="${next}"]`)?.focus()
  }

  return (
    <div
      ref={dayPickerRef}
      className={styles.dayPicker}
      role="tablist"
      aria-label={t.forecast_days}
      data-fade-start={dayPickerOverflow.start || undefined}
      data-fade-end={dayPickerOverflow.end || undefined}
    >
      {forecast.time.map((dateStr, i) => {
        const label = formatShortDay(dateStr, i === 0, t)
        const isSelected = selectedDayIndex === i
        const precipChance = forecast.precipitation_probability_max[i] ?? 0
        return (
          <button
            key={dateStr}
            type="button"
            role="tab"
            id={`forecast-day-${i}`}
            aria-selected={isSelected}
            aria-controls="forecast-hourly-panel"
            tabIndex={isSelected ? 0 : -1}
            data-day-index={i}
            className={`${styles.dayTab} ${isSelected ? styles.dayTabSelected : ''}`}
            onClick={() => onSelectDay(i)}
            onKeyDown={handleDayKeyDown}
          >
            <span className={styles.dayTabLabel}>{label}</span>
            <MeteoIcon
              className={styles.dayTabIcon}
              icon={getWeatherIcon(forecast.weather_code[i])}
              alt=""
              aria-hidden
              title={getWeatherLabel(forecast.weather_code[i], t.weather, t.weather_unknown)}
            />
            <span className={styles.dayTabTemps}>
              <span
                className={`${styles.dayTabMax} ${uncertainHighs[i] ? styles.dayTabMaxUncertain : ''}`}
                title={uncertainHighs[i] ? t.uncertain_hint : undefined}
              >
                {uncertainHighs[i] && (
                  <>
                    <span className={styles.approximately} aria-hidden>
                      ≈
                    </span>
                    <span className={a11y.visuallyHidden}>{t.approximately}</span>{' '}
                  </>
                )}
                {Math.round(forecast.temperature_2m_max[i])}
                {t.temp_unit}
              </span>
              <span className={styles.dayTabMin}>
                {Math.round(forecast.temperature_2m_min[i])}
                {t.temp_unit}
              </span>
            </span>
            {precipChance > 0 ? (
              <span className={styles.dayTabPrecip} title={t.precipitation_chance}>
                <span className={a11y.visuallyHidden}>{t.precipitation_chance}: </span>
                {precipChance}%
              </span>
            ) : (
              <span className={styles.dayTabPrecipPlaceholder} aria-hidden />
            )}
          </button>
        )
      })}
    </div>
  )
}
