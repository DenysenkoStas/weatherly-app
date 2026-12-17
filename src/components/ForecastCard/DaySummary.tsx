import type { ReactNode } from 'react'
import type { IconSources, WeatherDaily } from '../../types'
import { formatClock, getUvLevel } from '../../utils'
import type { UvLevel } from '../../utils'
import { raindropIcon, sunriseIcon, uvIndexIcon, windIcon } from '../../utils/detailIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import styles from './DaySummary.module.scss'

const DAY_SECONDS = 86_400

export interface DaySummaryTranslations {
  day_summary: string
  sunrise: string
  sunset: string
  polar_day: string
  polar_night: string
  uv_short: string
  uv_levels: Record<UvLevel, string>
  precipitation_amount: string
  precipitation_unit: string
  max_wind: string
  wind_gusts: string
  wind_unit: string
}

interface DaySummaryProps {
  forecast: WeatherDaily
  dayIndex: number
  t: DaySummaryTranslations
}

interface ItemProps {
  icon: IconSources
  iconClassName?: string
  children: ReactNode
}

function Item({ icon, iconClassName, children }: ItemProps) {
  return (
    <li className={styles.item}>
      <MeteoIcon
        className={`${styles.icon}${iconClassName ? ` ${iconClassName}` : ''}`}
        icon={icon}
        alt=""
      />
      <span>{children}</span>
    </li>
  )
}

/** The whole selected day in one row: daylight, the strongest UV and wind, all precipitation */
export function DaySummary({ forecast, dayIndex, t }: DaySummaryProps) {
  const clock = useClock()
  const daylight = forecast.daylight_duration[dayIndex]
  const uv = forecast.uv_index_max[dayIndex]
  const precipitation = forecast.precipitation_sum[dayIndex]
  const wind = forecast.wind_speed_10m_max[dayIndex]
  const gusts = forecast.wind_gusts_10m_max[dayIndex]

  // Without a sunrise or a sunset the API gives midnight for both
  const polar = daylight <= 0 ? t.polar_night : daylight >= DAY_SECONDS ? t.polar_day : null

  return (
    <ul className={styles.summary} aria-label={t.day_summary}>
      <Item icon={sunriseIcon}>
        {polar ?? (
          <>
            <span className={styles.visuallyHidden}>{t.sunrise} </span>
            {formatClock(forecast.sunrise[dayIndex], clock)}
            <span aria-hidden="true"> – </span>
            <span className={styles.visuallyHidden}>, {t.sunset} </span>
            {formatClock(forecast.sunset[dayIndex], clock)}
          </>
        )}
      </Item>
      {uv !== null && (
        <Item icon={uvIndexIcon}>
          {t.uv_short} {Math.round(uv)}
          <span className={styles.note}>, {t.uv_levels[getUvLevel(uv)]}</span>
        </Item>
      )}
      {precipitation !== null && (
        <Item icon={raindropIcon}>
          <span className={styles.visuallyHidden}>{t.precipitation_amount}: </span>
          {Number(precipitation.toFixed(1))} {t.precipitation_unit}
        </Item>
      )}
      {wind !== null && (
        <Item icon={windIcon} iconClassName={styles.windIcon}>
          <span className={styles.visuallyHidden}>{t.max_wind}: </span>
          {Math.round(wind)} {t.wind_unit}
          {gusts !== null && (
            <span className={styles.note}>
              , {t.wind_gusts.replace('{n}', String(Math.round(gusts)))}
            </span>
          )}
        </Item>
      )}
    </ul>
  )
}
