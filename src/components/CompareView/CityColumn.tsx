import type { Translations } from '../../types'
import { getWeatherLabel } from '../../utils'
import { getWeatherIcon } from '../../utils/wmoIcons'
import { MeteoIcon } from '../MeteoIcon'
import { RetryButton } from '../RetryButton'
import type { CompareCity, Side } from './compareCity'
import shared from './shared.module.scss'
import styles from './City.module.scss'

interface CityColumnProps {
  city: CompareCity
  side: Side
  tempUnit: string
  onRetry: () => void
  /** With it the city gets a button to remove it from the comparison */
  onRemove?: () => void
  t: Translations
}

/** The weather now in one of the two cities */
export function CityColumn({ city, side, tempUnit, onRetry, onRemove, t }: CityColumnProps) {
  const { name, weather, error } = city
  const removeLabel = name && t.compare.remove.replace('{city}', name)

  return (
    <div className={`${styles.city} ${shared[side]}`}>
      <div className={styles.cityHead}>
        <span className={styles.dot} aria-hidden />
        <h3 className={styles.cityName}>{name ?? <span className={styles.stub} />}</h3>
        {onRemove && removeLabel && (
          <button
            type="button"
            className={styles.remove}
            onClick={onRemove}
            aria-label={removeLabel}
            title={removeLabel}
          >
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
      {weather ? (
        <>
          <MeteoIcon
            className={styles.icon}
            icon={getWeatherIcon(weather.weather_code, weather.is_day === 1)}
            alt=""
            aria-hidden
          />
          <p className={styles.temp}>
            {Math.round(weather.temperature_2m)}
            {tempUnit}
          </p>
          <p className={styles.description}>
            {getWeatherLabel(weather.weather_code, t.weather, t.weather_unknown)}
          </p>
        </>
      ) : error ? (
        <div className={styles.error}>
          <p role="alert">{t.errors.fetch_failed}</p>
          <RetryButton onClick={onRetry} label={t.retry} />
        </div>
      ) : (
        <div className={styles.loadingBlock} aria-hidden />
      )}
    </div>
  )
}
