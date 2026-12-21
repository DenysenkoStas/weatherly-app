import type { ReactNode } from 'react'
import type { IconSources, WeatherDaily } from '../../types'
import { formatClock, getPolarState, getUvLevel } from '../../utils'
import type { HighRange, Outfit, PolarState, UvLevel } from '../../utils'
import { getOutfitIcon, hasSmallOutfitIcon } from '../../utils/outfitIcons'
import { formatOutfitSummary } from '../OutfitCard'
import type { OutfitTextTranslations } from '../OutfitCard'
import {
  raindropIcon,
  sunriseIcon,
  thermometerIcon,
  uvIndexIcon,
  windIcon,
} from '../../utils/detailIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import a11y from '../../styles/a11y.module.scss'
import styles from './DaySummary.module.scss'

export interface DaySummaryTranslations extends Record<PolarState, string>, OutfitTextTranslations {
  day_summary: string
  sunrise: string
  sunset: string
  uv_short: string
  uv_levels: Record<UvLevel, string>
  precipitation_amount: string
  precipitation_unit: string
  max_wind: string
  wind_gusts: string
  wind_unit: string
  uncertain_high: string
  uncertain_forecast: string
  precipitation_map: string
  precipitation_map_label: string
  daylight_hours: string
  precipitation_day: string
  outfit: string
  outfit_more: string
  outfit_more_label: string
}

interface DaySummaryProps {
  forecast: WeatherDaily
  dayIndex: number
  /** The range of the day's high when the models disagree about it */
  uncertainHigh: HighRange | null
  /** Open-Meteo's precipitation map around the city for this day */
  mapUrl: string
  /** What to wear: null for today after the evening */
  outfit: Outfit | null
  /** Takes the reader to the card with the details of the outfit */
  onOutfitDetails: () => void
  t: DaySummaryTranslations
}

interface ItemProps {
  icon: IconSources
  className?: string
  iconClassName?: string
  /** Says what the value is: the icon alone may not */
  title?: string
  children: ReactNode
}

function Item({ icon, className, iconClassName, title, children }: ItemProps) {
  return (
    <li className={`${styles.item}${className ? ` ${className}` : ''}`} title={title}>
      <MeteoIcon
        className={`${styles.icon}${iconClassName ? ` ${iconClassName}` : ''}`}
        icon={icon}
        alt=""
      />
      <span>{children}</span>
    </li>
  )
}

/**
 * The whole selected day in one row: daylight, the strongest UV and wind, all precipitation;
 * for an uncertain day also the range of its high. Next to the precipitation, a link to the map.
 * Last, what to wear, with a way to the card that tells it by the part of the day
 */
export function DaySummary({
  forecast,
  dayIndex,
  uncertainHigh,
  mapUrl,
  outfit,
  onOutfitDetails,
  t,
}: DaySummaryProps) {
  const clock = useClock()
  const polar = getPolarState(forecast.daylight_duration[dayIndex])
  const uv = forecast.uv_index_max[dayIndex]
  const precipitation = forecast.precipitation_sum[dayIndex]
  const wind = forecast.wind_speed_10m_max[dayIndex]
  const gusts = forecast.wind_gusts_10m_max[dayIndex]

  return (
    <ul className={styles.summary} aria-label={t.day_summary}>
      <Item icon={sunriseIcon} title={polar ? undefined : t.daylight_hours}>
        {polar ? (
          t[polar]
        ) : (
          <>
            <span className={a11y.visuallyHidden}>{t.sunrise} </span>
            {formatClock(forecast.sunrise[dayIndex], clock)}
            <span aria-hidden="true"> – </span>
            <span className={a11y.visuallyHidden}>, {t.sunset} </span>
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
        <Item icon={raindropIcon} title={t.precipitation_day}>
          <span className={a11y.visuallyHidden}>{t.precipitation_amount}: </span>
          {Number(precipitation.toFixed(1))} {t.precipitation_unit}
          <span className={styles.note} aria-hidden="true">
            {' · '}
          </span>
          <a
            className={styles.mapLink}
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.precipitation_map_label}
            title={t.precipitation_map_label}
          >
            {t.precipitation_map}
            <span aria-hidden="true"> ↗</span>
          </a>
        </Item>
      )}
      {wind !== null && (
        <Item icon={windIcon} iconClassName={styles.windIcon} title={t.max_wind}>
          <span className={a11y.visuallyHidden}>{t.max_wind}: </span>
          {Math.round(wind)} {t.wind_unit}
          {gusts !== null && (
            <span className={styles.note}>
              , {t.wind_gusts.replace('{n}', String(Math.round(gusts)))}
            </span>
          )}
        </Item>
      )}
      {uncertainHigh && (
        <Item icon={thermometerIcon} className={styles.uncertain}>
          {t.uncertain_high
            .replace('{low}', `${uncertainHigh.low}°`)
            .replace('{high}', `${uncertainHigh.high}°`)}
          <span className={styles.note}>, {t.uncertain_forecast}</span>
        </Item>
      )}
      {outfit && (
        <Item
          icon={getOutfitIcon(outfit.level)}
          className={styles.outfit}
          iconClassName={hasSmallOutfitIcon(outfit.level) ? styles.smallIcon : undefined}
          title={t.outfit}
        >
          <span className={a11y.visuallyHidden}>{t.outfit}: </span>
          {formatOutfitSummary(outfit, t)}
          <span className={styles.note} aria-hidden="true">
            {' · '}
          </span>
          <button
            type="button"
            className={styles.moreButton}
            onClick={onOutfitDetails}
            aria-label={t.outfit_more_label}
            title={t.outfit_more_label}
          >
            {t.outfit_more}
            <span aria-hidden="true"> ↓</span>
          </button>
        </Item>
      )}
    </ul>
  )
}
