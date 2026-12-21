import type { IconSources } from '../../types'
import { formatClock, formatDuration, getDaylightProgress, getPolarState } from '../../utils'
import { sunriseIcon, sunsetIcon } from '../../utils/detailIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import { MoonLine } from './MoonLine'
import type { WeatherDetailsTranslations } from './WeatherDetails'
import shared from './shared.module.scss'
import styles from './SunBlock.module.scss'

export interface SunTimes {
  sunrise: string
  sunset: string
  daylightDuration: number
}

interface SunEndProps {
  icon: IconSources
  time: string
  label: string
}

function SunEnd({ icon, time, label }: SunEndProps) {
  const clock = useClock()

  return (
    <div className={styles.sunEnd}>
      <MeteoIcon className={styles.sunIcon} icon={icon} width={40} height={40} />
      <span className={styles.sunTime}>{formatClock(time, clock)}</span>
      <span className={shared.label}>{label}</span>
    </div>
  )
}

interface SunBlockProps {
  sun: SunTimes
  /** The city's current time */
  time: string
  t: WeatherDetailsTranslations
}

/** Sunrise, sunset and how much of the day has passed; the polar day or night instead of them */
export function SunBlock({ sun, time, t }: SunBlockProps) {
  const polar = getPolarState(sun.daylightDuration)

  if (polar) {
    return (
      <div className={`${styles.sun} ${styles.polar}`}>
        <span className={styles.polarLabel}>{t[polar]}</span>
        <MoonLine t={t} />
      </div>
    )
  }

  const progress = getDaylightProgress(sun.sunrise, sun.sunset, time)

  return (
    <div className={styles.sun}>
      <SunEnd icon={sunriseIcon} time={sun.sunrise} label={t.sunrise} />

      <div className={styles.sunMiddle}>
        <div className={styles.sunTrack}>
          {progress !== null && (
            <>
              <div className={styles.sunFill} style={{ width: `${progress * 100}%` }} />
              <div className={styles.sunDot} style={{ left: `${progress * 100}%` }} />
            </>
          )}
        </div>
        <span className={shared.hint}>
          {t.daylight} {formatDuration(sun.daylightDuration, t)}
        </span>
        <MoonLine t={t} />
      </div>

      <SunEnd icon={sunsetIcon} time={sun.sunset} label={t.sunset} />
    </div>
  )
}
