import { useId } from 'react'
import type { WeatherCurrent } from '../../types'
import type {
  NormalComparison,
  Nowcast,
  NowcastKind,
  PrecipitationType,
  WeatherAlert,
  YesterdayComparison,
} from '../../utils'
import { getPrecipitationIcon, getWeatherIcon } from '../../utils/wmoIcons'
import { MeteoIcon } from '../MeteoIcon'
import { CheckIcon, CompareIcon, ShareIcon } from '../ThemeIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { formatClock, formatDeviceTime } from '../../utils'
import { WeatherAlerts } from './WeatherAlerts'
import type { WeatherAlertsTranslations } from './WeatherAlerts'
import a11y from '../../styles/a11y.module.scss'
import styles from './WeatherCard.module.scss'

interface WeatherCardTranslations extends WeatherAlertsTranslations {
  temp_unit: string
  compare: { open: string }
  updated_at: string
  updated_on: string
  offline: string
  colder_than_yesterday: string
  warmer_than_yesterday: string
  same_as_yesterday: string
  yesterday_at: string
  colder_than_normal: string
  warmer_than_normal: string
  normal_high: string
  nowcast: Record<PrecipitationType, Record<NowcastKind, string>>
  refresh: string
  share: string
  link_copied: string
  add_favorite: string
  remove_favorite: string
}

interface WeatherCardProps {
  city: string
  weather: WeatherCurrent
  description: string
  updatedAt: Date
  isFavorite: boolean
  // The data is a saved copy shown without network
  offline?: boolean
  // Current temperature against the same hour yesterday
  comparison?: YesterdayComparison | null
  // Today's high against the climate normal, when it is far from it
  normal?: NormalComparison | null
  // Rain or snow starting or stopping within the next 2 hours
  nowcast?: Nowcast | null
  // Hazards in the next two days
  alerts?: WeatherAlert[]
  // A silent refresh is running
  refreshing?: boolean
  onRefresh: () => void
  onShare: () => void
  onCompare: () => void
  /** Lets the app focus the button again after the comparison closes */
  compareButtonId?: string
  // The link was just copied (where the browser has no share sheet)
  shareCopied?: boolean
  onToggleFavorite: () => void
  t: WeatherCardTranslations
}

export function WeatherCard({
  city,
  weather,
  description,
  updatedAt,
  isFavorite,
  offline = false,
  comparison = null,
  normal = null,
  nowcast = null,
  alerts = [],
  refreshing = false,
  onRefresh,
  onShare,
  onCompare,
  compareButtonId,
  shareCopied = false,
  onToggleFavorite,
  t,
}: WeatherCardProps) {
  const cityId = useId()
  const clock = useClock()
  // In the app language and the chosen clock, not the browser's
  const time = formatDeviceTime(updatedAt, clock)
  // An offline copy can be from another day: then show the date too
  const isToday = updatedAt.toDateString() === new Date().toDateString()
  const stamp = isToday
    ? `${t.updated_at} ${time}`
    : `${t.updated_on} ${updatedAt.toLocaleDateString(clock.locale, { day: 'numeric', month: 'short' })}, ${time}`

  const yesterdayDetail = comparison
    ? t.yesterday_at
        .replace('{time}', formatClock(comparison.hour, clock))
        .replace('{temp}', `${comparison.yesterdayTemperature}${t.temp_unit}`)
    : undefined

  return (
    <section className={styles.card} aria-labelledby={cityId}>
      <button
        className={styles.refresh}
        onClick={onRefresh}
        disabled={refreshing}
        aria-label={t.refresh}
        aria-busy={refreshing}
        title={t.refresh}
      >
        <span className={refreshing ? styles.refreshSpinning : undefined} aria-hidden="true">
          ↻
        </span>
      </button>
      <button className={styles.share} onClick={onShare} aria-label={t.share} title={t.share}>
        {shareCopied ? (
          <CheckIcon className={styles.shareIcon} />
        ) : (
          <ShareIcon className={styles.shareIcon} />
        )}
      </button>
      <p className={a11y.visuallyHidden} role="status">
        {shareCopied ? t.link_copied : ''}
      </p>
      <button
        className={`${styles.favorite}${isFavorite ? ` ${styles.favoriteActive}` : ''}`}
        onClick={onToggleFavorite}
        aria-label={isFavorite ? t.remove_favorite : t.add_favorite}
        title={isFavorite ? t.remove_favorite : t.add_favorite}
      >
        {isFavorite ? '★' : '☆'}
      </button>

      <button
        id={compareButtonId}
        className={styles.compare}
        onClick={onCompare}
        aria-label={t.compare.open}
        title={t.compare.open}
      >
        <CompareIcon className={styles.shareIcon} />
      </button>

      <div className={styles.top}>
        <h2 id={cityId} className={styles.city}>
          {city}
        </h2>
        <p className={styles.description}>{description}</p>
      </div>

      <MeteoIcon
        className={styles.icon}
        icon={getWeatherIcon(weather.weather_code, weather.is_day === 1)}
        alt={description}
      />

      <div className={styles.tempBlock}>
        <div className={styles.temp}>
          {Math.round(weather.temperature_2m)}
          {t.temp_unit}
        </div>
        {comparison && (
          // The detail stays visible: touch screens can't hover for a tooltip
          <div className={styles.comparison}>
            <p className={styles.comparisonSummary}>
              {comparison.difference === 0
                ? t.same_as_yesterday
                : (comparison.difference < 0
                    ? t.colder_than_yesterday
                    : t.warmer_than_yesterday
                  ).replace('{n}', String(Math.abs(comparison.difference)))}
            </p>
            <p className={styles.comparisonDetail}>{yesterdayDetail}</p>
          </div>
        )}
        {normal && (
          <div className={styles.comparison}>
            <p className={styles.comparisonSummary}>
              {(normal.difference < 0 ? t.colder_than_normal : t.warmer_than_normal).replace(
                '{n}',
                String(Math.abs(normal.difference)),
              )}
            </p>
            <p className={styles.comparisonDetail}>
              {t.normal_high
                .replace('{high}', `${normal.high}${t.temp_unit}`)
                .replace('{normal}', `${normal.normalHigh}${t.temp_unit}`)}
            </p>
          </div>
        )}
      </div>

      {nowcast && (
        <p className={styles.nowcast}>
          <MeteoIcon className={styles.nowcastIcon} icon={getPrecipitationIcon(nowcast.type)} />
          {nowcast.kind === 'ongoing'
            ? t.nowcast[nowcast.type].ongoing
            : t.nowcast[nowcast.type][nowcast.kind].replace(
                '{time}',
                formatClock(nowcast.time, clock),
              )}
        </p>
      )}

      {alerts.length > 0 && <WeatherAlerts alerts={alerts} t={t} />}

      <p className={styles.updatedAt}>
        {stamp}
        {offline && <span className={styles.offline}> · {t.offline}</span>}
      </p>
    </section>
  )
}
