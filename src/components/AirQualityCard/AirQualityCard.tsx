import { useId } from 'react'
import type { AirQualityResponse } from '../../types'
import {
  AQI_LEVELS,
  getAirForecast,
  getAqiLevel,
  getAqiScalePosition,
  getCityHour,
} from '../../utils'
import { AirTrends } from './AirTrends'
import type { AirTrendsTranslations } from './AirTrends'
import styles from './AirQualityCard.module.scss'

interface AirQualityCardTranslations extends AirTrendsTranslations {
  air_quality: string
  pm_unit: string
  other_pollen: string
}

interface AirQualityCardProps {
  airQuality: AirQualityResponse
  t: AirQualityCardTranslations
}

function formatPm(value: number | null): string {
  return value === null ? '—' : String(Math.round(value))
}

export function AirQualityCard({ airQuality, t }: AirQualityCardProps) {
  const titleId = useId()
  const { current, hourly, timezone } = airQuality
  const aqi = current.european_aqi
  if (aqi === null) return null

  const level = getAqiLevel(aqi)
  const forecast = getAirForecast(hourly, getCityHour(new Date(), timezone))
  const { lowPollen } = forecast
  const hasTrends = forecast.aqi !== null || forecast.pollen.length > 0

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {t.air_quality}
      </h2>

      <div className={styles.body}>
        <div className={styles.summary}>
          <p className={styles.index}>
            <span className={styles.aqi}>{Math.round(aqi)}</span>
            <span className={styles.level} data-level={level}>
              {t.aqi_levels[level]}
            </span>
          </p>

          <div className={styles.scale} aria-hidden>
            {AQI_LEVELS.map((band) => (
              <span key={band} className={styles.band} data-level={band} />
            ))}
            <span className={styles.marker} style={{ left: `${getAqiScalePosition(aqi)}%` }} />
          </div>
        </div>

        <dl className={styles.pollutants}>
          <div className={styles.pollutant}>
            <dt className={styles.label}>PM2.5</dt>
            <dd className={styles.value}>
              {formatPm(current.pm2_5)} <span className={styles.unit}>{t.pm_unit}</span>
            </dd>
          </div>
          <div className={styles.pollutant}>
            <dt className={styles.label}>PM10</dt>
            <dd className={styles.value}>
              {formatPm(current.pm10)} <span className={styles.unit}>{t.pm_unit}</span>
            </dd>
          </div>
        </dl>
      </div>

      {hasTrends && <AirTrends forecast={forecast} t={t} />}

      {lowPollen.length > 0 && (
        <p className={`${styles.pollen} ${hasTrends ? styles.pollenOther : ''}`}>
          <span className={styles.pollenLabel}>
            {forecast.pollen.length > 0 ? t.other_pollen : t.pollen}:
          </span>{' '}
          {lowPollen.map((type) => `${t.pollen_types[type]} — ${t.pollen_levels.low}`).join(', ')}
        </p>
      )}
    </section>
  )
}
