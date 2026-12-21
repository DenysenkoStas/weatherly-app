import type { Translations } from '../../types'
import { formatDegrees } from '../../utils'
import type { ReadyCity } from './compareCity'
import styles from './CompareRows.module.scss'

interface CompareRowsProps {
  first: ReadyCity
  second: ReadyCity
  tempUnit: string
  windUnit: string
  t: Translations
}

/** The weather of the two cities side by side, and which one is warmer */
export function CompareRows({ first, second, tempUnit, windUnit, t }: CompareRowsProps) {
  const values = ({ weather, forecast }: ReadyCity) => ({
    highLow: `${formatDegrees(forecast.temperature_2m_max[0])} / ${formatDegrees(forecast.temperature_2m_min[0])}`,
    feelsLike: `${Math.round(weather.apparent_temperature)}${tempUnit}`,
    wind: `${Math.round(weather.wind_speed_10m)} ${windUnit}`,
    humidity: `${weather.relative_humidity_2m}%`,
    precipitation: `${Number((forecast.precipitation_sum[0] ?? 0).toFixed(1))} ${t.precipitation_unit}`,
  })
  const a = values(first)
  const b = values(second)
  const rows = [
    { label: t.compare.high_low, key: 'highLow' },
    { label: t.feels_like, key: 'feelsLike' },
    { label: t.wind, key: 'wind' },
    { label: t.humidity, key: 'humidity' },
    { label: t.compare.precipitation_day, key: 'precipitation' },
  ] as const

  const difference =
    Math.round(second.weather.temperature_2m) - Math.round(first.weather.temperature_2m)
  const summary =
    difference === 0
      ? t.compare.same
      : t.compare.warmer
          .replace('{city}', difference > 0 ? second.name : first.name)
          .replace('{n}', String(Math.abs(difference)))

  return (
    <>
      <dl className={styles.rows}>
        {rows.map(({ label, key }) => (
          <div key={key} className={styles.row}>
            <dd className={styles.value}>{a[key]}</dd>
            <dt className={styles.label}>{label}</dt>
            <dd className={styles.value}>{b[key]}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.summary}>{summary}</p>
    </>
  )
}
