import type { ReactNode } from 'react'
import type { IconSources, WeatherCurrent } from '../../types'
import {
  formatDuration,
  formatClock,
  getCompassIndex,
  getDaylightProgress,
  getMoonPhase,
  getPolarState,
  getUvLevel,
  getVisibility,
} from '../../utils'
import type { MoonPhase, PolarState, UvLevel, Visibility, VisibilityLevel } from '../../utils'
import {
  barometerIcon,
  humidityIcon,
  sunriseIcon,
  sunsetIcon,
  thermometerIcon,
  uvIndexIcon,
  visibilityIcon,
  windIcon,
} from '../../utils/detailIcons'
import { getMoonIcon } from '../../utils/wmoIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import styles from './WeatherDetails.module.scss'

export interface WeatherDetailsTranslations extends Record<PolarState, string> {
  weather_details: string
  feels_like: string
  humidity: string
  wind: string
  wind_unit: string
  temp_unit: string
  pressure: string
  pressure_unit: string
  uv_index: string
  uv_levels: Record<UvLevel, string>
  visibility: string
  visibility_units: Record<Visibility['unit'], string>
  visibility_levels: Record<VisibilityLevel, string>
  wind_gusts: string
  wind_up_to: string
  directions: readonly string[]
  sunrise: string
  sunset: string
  daylight: string
  moon_phases: Record<MoonPhase, string>
  moon_illuminated: string
  moon_title: string
  hours_short: string
  minutes_short: string
}

export interface SunTimes {
  sunrise: string
  sunset: string
  daylightDuration: number
}

interface WeatherDetailsProps {
  weather: WeatherCurrent
  sun: SunTimes | null
  // inline: part of the weather card (mobile); card: a card of its own (desktop)
  variant?: 'inline' | 'card'
  t: WeatherDetailsTranslations
}

interface DetailProps {
  icon: IconSources
  iconClassName?: string
  label: string
  value: ReactNode
  hint?: ReactNode
}

function Detail({ icon, iconClassName, label, value, hint }: DetailProps) {
  return (
    <div className={styles.detail}>
      <MeteoIcon
        className={`${styles.detailIcon}${iconClassName ? ` ${iconClassName}` : ''}`}
        icon={icon}
        alt=""
        width={36}
        height={36}
      />
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
      {hint && <span className={styles.hint}>{hint}</span>}
    </div>
  )
}

export function WeatherDetails({ weather, sun, variant = 'inline', t }: WeatherDetailsProps) {
  const isCard = variant === 'card'
  const clock = useClock()
  const direction = t.directions[getCompassIndex(weather.wind_direction_10m)]
  const wind = Math.round(weather.wind_speed_10m)
  const gusts = Math.round(weather.wind_gusts_10m)
  const visibility = getVisibility(weather.visibility)
  const uvLevel = getUvLevel(weather.uv_index)
  const polar = sun ? getPolarState(sun.daylightDuration) : null
  const daylightProgress = sun ? getDaylightProgress(sun.sunrise, sun.sunset, weather.time) : null
  // The same for every city: the moment the data is shown
  const moon = getMoonPhase(new Date())

  const moonPhase = (
    <span className={styles.moon} title={t.moon_title}>
      <MeteoIcon className={styles.moonIcon} icon={getMoonIcon(moon.phase)} />
      {/* One block, so a narrow screen wraps the name and keeps "· 89%" with it */}
      <span className={styles.moonText}>
        {t.moon_phases[moon.phase]}
        <span aria-hidden="true">{'\u00a0·\u00a0'}</span>
        <span className={styles.visuallyHidden}>, {t.moon_illuminated} </span>
        {Math.round(moon.illumination * 100)}%
      </span>
    </span>
  )

  // On desktop the details are a card of their own, so they get a region name
  const Root = isCard ? 'section' : 'div'

  return (
    <Root
      className={isCard ? styles.card : styles.inline}
      aria-label={isCard ? t.weather_details : undefined}
    >
      <div className={styles.details}>
        <Detail
          icon={thermometerIcon}
          label={t.feels_like}
          value={`${Math.round(weather.apparent_temperature)}${t.temp_unit}`}
        />
        <Detail icon={humidityIcon} label={t.humidity} value={`${weather.relative_humidity_2m}%`} />
        <Detail
          icon={windIcon}
          iconClassName={styles.paleIcon}
          label={t.wind}
          value={
            <>
              <svg
                className={styles.windArrow}
                style={{ transform: `rotate(${weather.wind_direction_10m + 180}deg)` }}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 20V4M6 10l6-6 6 6" />
              </svg>
              {wind} {t.wind_unit}
            </>
          }
          hint={
            <>
              {direction}
              {gusts > wind && (
                <>
                  <span aria-hidden="true">
                    , {t.wind_up_to.replace('{n}', String(gusts)).replaceAll(' ', '\u00a0')}
                  </span>
                  <span className={styles.visuallyHidden}>
                    , {t.wind_gusts.replace('{n}', String(gusts))}
                  </span>
                </>
              )}
            </>
          }
        />
        <Detail
          icon={barometerIcon}
          label={t.pressure}
          value={`${Math.round(weather.pressure_msl)} ${t.pressure_unit}`}
        />
        <Detail
          icon={uvIndexIcon}
          label={t.uv_index}
          value={Math.round(weather.uv_index)}
          hint={t.uv_levels[uvLevel]}
        />
        <Detail
          icon={visibilityIcon}
          iconClassName={styles.paleIcon}
          label={t.visibility}
          value={`${visibility.value} ${t.visibility_units[visibility.unit]}`}
          hint={t.visibility_levels[visibility.level]}
        />
      </div>

      {polar && (
        <div className={`${styles.sun} ${styles.polar}`}>
          <span className={styles.polarLabel}>{t[polar]}</span>
          {moonPhase}
        </div>
      )}

      {sun && !polar && (
        <div className={styles.sun}>
          <div className={styles.sunEnd}>
            <MeteoIcon className={styles.sunIcon} icon={sunriseIcon} width={40} height={40} />
            <span className={styles.sunTime}>{formatClock(sun.sunrise, clock)}</span>
            <span className={styles.label}>{t.sunrise}</span>
          </div>

          <div className={styles.sunMiddle}>
            <div className={styles.sunTrack}>
              {daylightProgress !== null && (
                <>
                  <div className={styles.sunFill} style={{ width: `${daylightProgress * 100}%` }} />
                  <div className={styles.sunDot} style={{ left: `${daylightProgress * 100}%` }} />
                </>
              )}
            </div>
            <span className={styles.hint}>
              {t.daylight} {formatDuration(sun.daylightDuration, t)}
            </span>
            {moonPhase}
          </div>

          <div className={styles.sunEnd}>
            <MeteoIcon className={styles.sunIcon} icon={sunsetIcon} width={40} height={40} />
            <span className={styles.sunTime}>{formatClock(sun.sunset, clock)}</span>
            <span className={styles.label}>{t.sunset}</span>
          </div>
        </div>
      )}
    </Root>
  )
}
