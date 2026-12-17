import type { AirForecast, AirTrend, AqiLevel, Clock, PollenLevel, PollenType } from '../../utils'
import { formatHourLabel } from '../../utils'
import { useClock } from '../../hooks/useTimeFormat'
import styles from './AirTrends.module.scss'

export interface AirTrendsTranslations {
  air: string
  air_forecast: string
  air_times: Record<'range' | 'from' | 'until' | 'returns' | 'throughout', string>
  aqi_levels: Record<AqiLevel, string>
  pollen: string
  pollen_types: Record<PollenType, string>
  pollen_levels: Record<PollenLevel, string>
  no_pollen: string
  now: string
}

interface AirTrendsProps {
  forecast: AirForecast
  t: AirTrendsTranslations
}

// Hours between the labels under the rows
const AXIS_STEP = 4

/** "high 07:00–13:00", "high from 07:00", "high until 13:00 and from 07:00" */
function formatWorst<Level>(
  { start, end, again }: AirTrend<Level>,
  level: string,
  clock: Clock,
  times: AirTrendsTranslations['air_times'],
): string {
  const template = start
    ? end
      ? times.range
      : times.from
    : end
      ? again
        ? times.returns
        : times.until
      : times.throughout
  const from = start ?? again

  return template
    .replace('{level}', level)
    .replace('{start}', from ? formatHourLabel(from, clock) : '')
    .replace('{end}', end ? formatHourLabel(end, clock) : '')
}

/** The next 24 hours: a row of coloured hours for the air and for each type of pollen */
export function AirTrends({ forecast, t }: AirTrendsProps) {
  const clock = useClock()
  const { hours, aqi, pollen } = forecast
  const columns = { gridTemplateColumns: `repeat(${hours.length}, minmax(0, 1fr))` }

  const aqiLabel = (level: AqiLevel) => t.aqi_levels[level].toLowerCase()

  return (
    <div className={styles.trends}>
      <ul className={styles.rows} aria-label={t.air_forecast}>
        {aqi && (
          <li className={styles.row}>
            <p className={styles.text}>
              <span className={styles.name}>{t.air}</span>{' '}
              <span className={styles.levels}>
                {aqi.start && aqi.levels[0] && `${aqiLabel(aqi.levels[0])}, `}
                <span className={styles.worst}>
                  {formatWorst(aqi, aqiLabel(aqi.worst), clock, t.air_times)}
                </span>
              </span>
            </p>
            <div className={styles.strip} style={columns} aria-hidden>
              {aqi.levels.map((level, i) => (
                <span key={hours[i]} className={styles.hour} data-level={level ?? undefined} />
              ))}
            </div>
          </li>
        )}

        {pollen.map((trend) => (
          <li key={trend.type} className={styles.row}>
            <p className={styles.text}>
              <span>
                <span className={styles.prefix}>{t.pollen}: </span>
                <span className={styles.name}>{t.pollen_types[trend.type]}</span>
              </span>{' '}
              <span className={styles.levels}>
                {trend.start &&
                  `${trend.levels[0] ? t.pollen_levels[trend.levels[0]] : t.no_pollen}, `}
                <span className={styles.worst}>
                  {formatWorst(trend, t.pollen_levels[trend.worst], clock, t.air_times)}
                </span>
              </span>
            </p>
            <div className={styles.strip} style={columns} aria-hidden>
              {trend.levels.map((level, i) => (
                <span key={hours[i]} className={styles.hour} data-pollen={level ?? undefined} />
              ))}
            </div>
          </li>
        ))}
      </ul>

      <div className={styles.axis} style={columns} aria-hidden>
        {hours.map(
          (hour, i) =>
            // A label needs the width of its whole step
            i % AXIS_STEP === 0 &&
            i + AXIS_STEP <= hours.length && (
              <span key={hour} className={styles.axisLabel}>
                {i === 0 ? t.now : formatHourLabel(hour, clock)}
              </span>
            ),
        )}
      </div>
    </div>
  )
}
