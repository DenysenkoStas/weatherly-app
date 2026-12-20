import { useMemo } from 'react'
import type { TemperatureUnit, WeatherDaily } from '../../types'
import { getRangeGradient, getRangePosition, getUncertainHighs, getWeatherLabel } from '../../utils'
import type { HighSpread } from '../../utils'
import { getWeatherIcon } from '../../utils/wmoIcons'
import { MeteoIcon } from '../MeteoIcon'
import styles from './DaysOverview.module.scss'

export interface DaysOverviewTranslations {
  days: readonly string[]
  today: string
  days_overview: string
  temperature_range: string
  precipitation_chance: string
  approximately: string
  uncertain_hint: string
  weather: Record<number, string>
  weather_unknown: string
}

interface DaysOverviewProps {
  forecast: WeatherDaily
  unit: TemperatureUnit
  /** The temperature now: a dot on today's bar */
  current: number | null
  highSpread: HighSpread | null
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  t: DaysOverviewTranslations
}

// Without the letter: two temperatures in every row, the unit is shown elsewhere
const degrees = (value: number) => `${Math.round(value)}°`

export function DaysOverview({
  forecast,
  unit,
  current,
  highSpread,
  selectedDayIndex,
  onSelectDay,
  t,
}: DaysOverviewProps) {
  const uncertainHighs = useMemo(
    () => getUncertainHighs(forecast, highSpread, unit),
    [forecast, highSpread, unit],
  )
  // One scale for all the days, so a cold week shows at a glance
  const scale = {
    min: Math.min(...forecast.temperature_2m_min),
    max: Math.max(...forecast.temperature_2m_max),
  }
  const title = t.days_overview.replace('{n}', String(forecast.time.length))

  return (
    <section className={styles.card} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.list}>
        {forecast.time.map((dateStr, i) => {
          const date = new Date(dateStr)
          const label = i === 0 ? t.today : `${t.days[date.getUTCDay()]} ${date.getUTCDate()}`
          const min = forecast.temperature_2m_min[i]
          const max = forecast.temperature_2m_max[i]
          const chance = forecast.precipitation_probability_max[i] ?? 0
          const weather = getWeatherLabel(forecast.weather_code[i], t.weather, t.weather_unknown)
          const uncertain = uncertainHighs[i] !== null
          const position = getRangePosition(
            min,
            max,
            scale,
            i === 0 && current !== null ? current : undefined,
          )
          return (
            <li key={dateStr}>
              <button
                type="button"
                className={`${styles.row} ${i === selectedDayIndex ? styles.selected : ''}`}
                aria-current={i === selectedDayIndex || undefined}
                onClick={() => onSelectDay(i)}
              >
                <span className={styles.label}>{label}</span>
                <span className={styles.weather}>
                  <MeteoIcon
                    className={styles.icon}
                    icon={getWeatherIcon(forecast.weather_code[i])}
                    alt=""
                    aria-hidden
                    title={weather}
                  />
                  <span className={styles.visuallyHidden}>, {weather}</span>
                  {chance > 0 && (
                    <span className={styles.chance} title={t.precipitation_chance}>
                      <span className={styles.visuallyHidden}>, {t.precipitation_chance}:</span>{' '}
                      {chance}%
                    </span>
                  )}
                </span>
                <span className={styles.visuallyHidden}>
                  ,{' '}
                  {t.temperature_range
                    .replace('{min}', degrees(min))
                    .replace('{max}', `${uncertain ? `${t.approximately} ` : ''}${degrees(max)}`)}
                </span>
                <span className={styles.min} aria-hidden>
                  {degrees(min)}
                </span>
                <span className={styles.track} aria-hidden>
                  <span
                    className={styles.range}
                    style={{
                      left: `${position.start}%`,
                      width: `${position.width}%`,
                      background: getRangeGradient(min, max, unit),
                    }}
                  >
                    {position.current !== null && (
                      <span className={styles.dot} style={{ left: `${position.current}%` }} />
                    )}
                  </span>
                </span>
                <span
                  className={`${styles.max} ${uncertain ? styles.uncertain : ''}`}
                  title={uncertain ? t.uncertain_hint : undefined}
                  aria-hidden
                >
                  {uncertain && '≈'}
                  {degrees(max)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
