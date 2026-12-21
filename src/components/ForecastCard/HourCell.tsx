import { memo } from 'react'
import { formatHourLabel, getCompassIndex, getWeatherLabel } from '../../utils'
import type { HourlyEntry } from '../../utils'
import { getWeatherIcon } from '../../utils/wmoIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import { WindArrowIcon } from '../ThemeIcons'
import { getHourlyValue } from './hourlyView'
import type { HourlyView } from './hourlyView'
import a11y from '../../styles/a11y.module.scss'
import styles from './HourCell.module.scss'

export interface HourCellTranslations {
  temp_unit: string
  wind_unit: string
  precipitation_unit: string
  directions: readonly string[]
  now: string
  precipitation_chance: string
  weather: Record<number, string>
  weather_unknown: string
}

interface HourCellProps {
  hour: HourlyEntry
  index: number
  view: HourlyView
  isCurrent: boolean
  /** One of the best hours to be outside */
  isOutdoor: boolean
  t: HourCellTranslations
}

/**
 * An hour of the forecast: the time, the weather, the value of the chosen view, the rain chance.
 * Memoized: the row renders again whenever an edge fades in or out while it scrolls
 */
export const HourCell = memo(function HourCell({
  hour,
  index,
  view,
  isCurrent,
  isOutdoor,
  t,
}: HourCellProps) {
  const clock = useClock()
  const weather = getWeatherLabel(hour.weatherCode, t.weather, t.weather_unknown)

  const renderValue = () => {
    switch (view) {
      case 'temperature':
      case 'feels_like':
        return `${Math.round(getHourlyValue[view](hour))}${t.temp_unit}`
      case 'wind':
        return (
          <>
            <WindArrowIcon className={styles.windArrow} direction={hour.windDirection} />
            {Math.round(hour.windSpeed)}
            <span className={a11y.visuallyHidden}>
              {` ${t.wind_unit}, ${t.directions[getCompassIndex(hour.windDirection)]}`}
            </span>
          </>
        )
      case 'precipitation':
        return (
          <>
            {Number(hour.precipitation.toFixed(1))}
            <span className={a11y.visuallyHidden}> {t.precipitation_unit}</span>
          </>
        )
    }
  }

  return (
    <div
      role="listitem"
      aria-current={isCurrent ? 'time' : undefined}
      style={{ gridColumn: index + 1 }}
      data-hour-index={index}
      className={`${styles.hourCell} ${isCurrent ? styles.hourCellCurrent : ''} ${isOutdoor ? styles.hourCellOutdoor : ''}`}
    >
      <span className={styles.hourTime}>
        {isCurrent && <span className={a11y.visuallyHidden}>{t.now}, </span>}
        {formatHourLabel(hour.time, clock)}
      </span>
      <MeteoIcon
        className={styles.hourIcon}
        icon={getWeatherIcon(hour.weatherCode, hour.isDay)}
        alt={weather}
        title={weather}
      />
      <span className={styles.hourValue}>{renderValue()}</span>
      {hour.precipitationProbability > 0 ? (
        <span className={styles.hourPrecip}>
          <span className={a11y.visuallyHidden}>{t.precipitation_chance}: </span>
          {hour.precipitationProbability}%
        </span>
      ) : (
        <span className={styles.hourPrecipPlaceholder} aria-hidden />
      )}
    </div>
  )
})
