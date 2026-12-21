import type { Translations } from '../../types'
import {
  formatClock,
  formatDegrees,
  formatFullDay,
  formatHourLabel,
  getChartPoints,
  getCompareHours,
  getLinePath,
  haveDifferentClocks,
} from '../../utils'
import type { CompareTimeMode } from '../../utils'
import { useClock } from '../../hooks/useTimeFormat'
import { SegmentedControl } from '../SegmentedControl'
import type { ReadyCity } from './compareCity'
import a11y from '../../styles/a11y.module.scss'
import shared from './shared.module.scss'
import styles from './HourlyChart.module.scss'

const CHART_STEP = 10
const CHART_MIN_RANGE = 8
const LABEL_EVERY = 6
const TIME_MODES: readonly CompareTimeMode[] = ['local', 'same']

// Yesterday's and the forecast's hours together
const hoursOf = (city: ReadyCity) => ({
  time: [...(city.yesterday?.time ?? []), ...city.hourly.time],
  temperature: [...(city.yesterday?.temperature_2m ?? []), ...city.hourly.temperature_2m],
  timeZone: city.timezone,
})

interface HourlyChartProps {
  first: ReadyCity
  second: ReadyCity
  date: string
  isToday: boolean
  timeMode: CompareTimeMode
  onTimeModeChange: (mode: CompareTimeMode) => void
  t: Translations
}

/** The temperature of the two cities over a day, as two lines on one scale */
export function HourlyChart({
  first,
  second,
  date,
  isToday,
  timeMode,
  onTimeModeChange,
  t,
}: HourlyChartProps) {
  const clock = useClock()
  const canSwitch = haveDifferentClocks(first.timezone, second.timezone, date)
  const mode = canSwitch ? timeMode : 'local'
  const hours = getCompareHours(hoursOf(first), hoursOf(second), date, mode)
  const count = Math.max(hours.a.length, hours.b.length)
  const width = (count - 1) * CHART_STEP
  const known = (values: (number | null)[]) =>
    values.flatMap((value, i) => (value === null ? [] : [{ value, i }]))
  const a = known(hours.a)
  const b = known(hours.b)
  // One scale for both lines
  const all = getChartPoints(
    [...a, ...b].map((p) => p.value),
    CHART_STEP,
    0,
    15,
    CHART_MIN_RANGE,
  )
  const pointsA = all.slice(0, a.length).map((p, k) => ({ ...p, x: a[k].i * CHART_STEP }))
  const pointsB = all.slice(a.length).map((p, k) => ({ ...p, x: b[k].i * CHART_STEP }))
  const values = [...a, ...b].map((p) => p.value)
  const dayTitle = formatFullDay(date, isToday, t)
  // The same moment shows each city's own hours, one row in its colour
  const showSecondHours = mode === 'same' && hours.timeB

  // A half-hour zone (India) has minutes in the second city's hours, also on a 12-hour clock
  const hourLabel = (time: string) =>
    time.endsWith(':00') ? formatHourLabel(time, clock) : formatClock(time, clock)
  const label = (time: string, i: number) => (
    <span key={time} style={{ left: `${(i / (count - 1)) * 100}%` }}>
      {hourLabel(time)}
    </span>
  )

  return (
    <section
      className={`${shared.card} ${styles.hourly}`}
      aria-label={`${t.compare.hourly}, ${dayTitle}`}
    >
      <div className={styles.hourlyHead}>
        <h2 className={shared.title}>
          {t.compare.hourly} · {dayTitle}
        </h2>
        {canSwitch && (
          <SegmentedControl
            compact
            className={styles.modes}
            legend={t.compare.time_mode}
            options={TIME_MODES}
            value={mode}
            labels={t.compare.time_modes}
            onChange={onTimeModeChange}
          />
        )}
      </div>
      <div className={styles.legend} aria-hidden>
        <span className={shared.a}>
          <span className={styles.line} />
          {first.name}
        </span>
        <span className={shared.b}>
          <span className={styles.line} />
          {second.name}
        </span>
      </div>
      <div className={styles.chart} aria-hidden>
        <span className={styles.axisMax}>{formatDegrees(Math.max(...values))}</span>
        <span className={styles.axisMin}>{formatDegrees(Math.min(...values))}</span>
        <svg viewBox={`0 0 ${width} 100`} preserveAspectRatio="none" className={styles.svg}>
          <path d={getLinePath(pointsA)} className={styles.pathA} />
          <path d={getLinePath(pointsB)} className={styles.pathB} />
        </svg>
      </div>
      <div
        className={`${styles.hours} ${showSecondHours ? `${styles.cityHours} ${shared.a}` : ''}`}
        aria-hidden
      >
        {hours.time.map((time, i) => (i % LABEL_EVERY === 0 ? label(time, i) : null))}
      </div>
      {showSecondHours && (
        <div className={`${styles.hours} ${styles.cityHours} ${shared.b}`} aria-hidden>
          {hours.timeB?.map((time, i) => (i % LABEL_EVERY === 0 ? label(time, i) : null))}
        </div>
      )}
      {/* A table ignores the 1px width of the class: long names would widen the page */}
      <div className={a11y.visuallyHidden}>
        <table>
          <tbody>
            {hours.time.map((time, i) => {
              const value = hours.b[i]
              const timeB = hours.timeB?.[i]
              return (
                <tr key={time}>
                  <th>{formatHourLabel(time, clock)}</th>
                  <td>
                    {first.name} {hours.a[i] !== null ? formatDegrees(hours.a[i]) : '—'}
                  </td>
                  <td>
                    {second.name}
                    {timeB && ` ${hourLabel(timeB)}`}{' '}
                    {value !== null && value !== undefined ? formatDegrees(value) : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
