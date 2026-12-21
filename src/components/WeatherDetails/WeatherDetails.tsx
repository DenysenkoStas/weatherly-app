import type { ReactNode } from 'react'
import type { IconSources, PressureUnit, WeatherCurrent } from '../../types'
import { formatPressure, getCompassIndex, getUvLevel, getVisibility } from '../../utils'
import type { MoonPhase, PolarState, UvLevel, Visibility, VisibilityLevel } from '../../utils'
import {
  barometerIcon,
  humidityIcon,
  thermometerIcon,
  uvIndexIcon,
  visibilityIcon,
  windIcon,
} from '../../utils/detailIcons'
import { MeteoIcon } from '../MeteoIcon'
import { WindArrowIcon } from '../ThemeIcons'
import { SunBlock } from './SunBlock'
import type { SunTimes } from './SunBlock'
import a11y from '../../styles/a11y.module.scss'
import shared from './shared.module.scss'
import styles from './WeatherDetails.module.scss'

export interface WeatherDetailsTranslations extends Record<PolarState, string> {
  weather_details: string
  feels_like: string
  humidity: string
  wind: string
  wind_unit: string
  temp_unit: string
  pressure: string
  pressure_units: Record<PressureUnit, string>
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

interface WeatherDetailsProps {
  weather: WeatherCurrent
  sun: SunTimes | null
  pressureUnit: PressureUnit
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
      <span className={shared.label}>{label}</span>
      <span className={styles.value}>{value}</span>
      {hint && <span className={shared.hint}>{hint}</span>}
    </div>
  )
}

export function WeatherDetails({ weather, sun, pressureUnit, t }: WeatherDetailsProps) {
  const direction = t.directions[getCompassIndex(weather.wind_direction_10m)]
  const wind = Math.round(weather.wind_speed_10m)
  const gusts = Math.round(weather.wind_gusts_10m)
  const visibility = getVisibility(weather.visibility)
  const uvLevel = getUvLevel(weather.uv_index)

  return (
    <section className={styles.card} aria-label={t.weather_details}>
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
              <WindArrowIcon className={styles.windArrow} direction={weather.wind_direction_10m} />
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
                  <span className={a11y.visuallyHidden}>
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
          value={formatPressure(weather.pressure_msl, pressureUnit)}
          // Under the number: "765 мм рт. ст." is too wide for a tile on a narrow screen
          hint={t.pressure_units[pressureUnit]}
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

      {sun && <SunBlock sun={sun} time={weather.time} t={t} />}
    </section>
  )
}
