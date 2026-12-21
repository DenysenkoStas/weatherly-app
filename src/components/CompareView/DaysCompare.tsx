import type { Translations, WeatherDaily } from '../../types'
import { formatDegrees, formatShortDay, getRangePosition } from '../../utils'
import type { ReadyCity, Side } from './compareCity'
import a11y from '../../styles/a11y.module.scss'
import shared from './shared.module.scss'
import styles from './DaysCompare.module.scss'

interface DaysCompareProps {
  first: ReadyCity
  second: ReadyCity
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  t: Translations
}

/** The days both forecasts have: a temperature range of each city on one scale */
export function DaysCompare({ first, second, selectedDayIndex, onSelectDay, t }: DaysCompareProps) {
  const days = first.forecast.time.flatMap((date, i) => {
    const j = second.forecast.time.indexOf(date)
    return j === -1 ? [] : [{ date, i, j }]
  })
  const lows = days.flatMap(({ i, j }) => [
    first.forecast.temperature_2m_min[i],
    second.forecast.temperature_2m_min[j],
  ])
  const highs = days.flatMap(({ i, j }) => [
    first.forecast.temperature_2m_max[i],
    second.forecast.temperature_2m_max[j],
  ])
  const scale = { min: Math.min(...lows), max: Math.max(...highs) }
  const title = t.days_overview.replace('{n}', String(days.length))

  return (
    <section className={`${shared.card} ${styles.days}`} aria-label={title}>
      <h2 className={shared.title}>{title}</h2>
      <ul className={styles.dayList}>
        {days.map(({ date, i, j }) => {
          const label = formatShortDay(date, i === 0, t)
          const bar = (forecast: WeatherDaily, k: number, side: Side) => {
            const pos = getRangePosition(
              forecast.temperature_2m_min[k],
              forecast.temperature_2m_max[k],
              scale,
            )
            return (
              <span className={`${styles.bar} ${shared[side]}`}>
                <span style={{ left: `${pos.start}%`, width: `${pos.width}%` }} />
              </span>
            )
          }
          const range = (forecast: WeatherDaily, k: number) =>
            `${formatDegrees(forecast.temperature_2m_min[k])}…${formatDegrees(forecast.temperature_2m_max[k])}`
          return (
            <li key={date}>
              <button
                type="button"
                className={`${styles.dayRow} ${i === selectedDayIndex ? styles.selected : ''}`}
                aria-current={i === selectedDayIndex || undefined}
                onClick={() => onSelectDay(i)}
              >
                <span className={styles.dayLabel}>{label}</span>
                <span className={styles.bars} aria-hidden>
                  {bar(first.forecast, i, 'a')}
                  {bar(second.forecast, j, 'b')}
                </span>
                <span className={styles.ranges}>
                  <span className={shared.a}>
                    <span className={a11y.visuallyHidden}>{first.name} </span>
                    {range(first.forecast, i)}
                  </span>
                  <span className={shared.b}>
                    <span className={a11y.visuallyHidden}>, {second.name} </span>
                    {range(second.forecast, j)}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
