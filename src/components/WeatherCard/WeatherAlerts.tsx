import { formatHourLabel } from '../../utils'
import type { AlertKind, Clock, WeatherAlert } from '../../utils'
import { alertIcons } from '../../utils/alertIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import styles from './WeatherAlerts.module.scss'

export interface WeatherAlertsTranslations {
  alerts_label: string
  alerts: Record<AlertKind, string>
  alert_days: readonly string[]
  alert_times: Record<'range' | 'from' | 'until' | 'until_day' | 'throughout', string>
  wind_unit: string
}

interface WeatherAlertsProps {
  alerts: WeatherAlert[]
  t: WeatherAlertsTranslations
}

/** "today 19:00–23:00", "tomorrow from 22:00", "until 17:00" */
function formatWhen({ start, end }: WeatherAlert, clock: Clock, t: WeatherAlertsTranslations) {
  const times = t.alert_times
  const fill = (template: string, day = 0) =>
    template
      .replace('{day}', t.alert_days[day])
      .replace('{start}', start ? formatHourLabel(start.time, clock) : '')
      .replace('{end}', end ? formatHourLabel(end.time, clock) : '')

  if (start) return fill(end ? times.range : times.from, start.day)
  if (end) return fill(end.day === 0 ? times.until : times.until_day, end.day)
  return times.throughout
}

/** Hazards of the next two days, a line for each */
export function WeatherAlerts({ alerts, t }: WeatherAlertsProps) {
  const clock = useClock()

  return (
    <ul className={styles.alerts} aria-label={t.alerts_label}>
      {alerts.map((alert) => (
        <li key={alert.kind} className={styles.alert}>
          <MeteoIcon
            className={`${styles.icon}${alert.kind === 'gusts' ? ` ${styles.windIcon}` : ''}`}
            icon={alertIcons[alert.kind]}
          />
          <span>
            <strong className={styles.hazard}>
              {t.alerts[alert.kind].replace(
                '{n}',
                `${Math.round(alert.gusts ?? 0)} ${t.wind_unit}`,
              )}
            </strong>{' '}
            <span className={styles.when}>{formatWhen(alert, clock, t)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
