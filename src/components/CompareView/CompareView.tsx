import { useEffect, useId, useRef } from 'react'
import type {
  FavoriteCity,
  Translations,
  Units,
  WeatherCurrent,
  WeatherDaily,
  WeatherHourly,
} from '../../types'
import {
  formatHourLabel,
  getChartPoints,
  getLinePath,
  getRangePosition,
  getWeatherLabel,
} from '../../utils'
import { getWeatherIcon } from '../../utils/wmoIcons'
import { isPageShortcut } from '../../utils/shortcuts'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import styles from './CompareView.module.scss'

export interface CompareCity {
  /** null while the name is loading */
  name: string | null
  weather: WeatherCurrent | null
  forecast: WeatherDaily | null
  hourly: WeatherHourly | null
  /** The weather couldn't be loaded */
  error?: boolean
}

type Side = 'a' | 'b'

interface CompareViewProps {
  first: CompareCity
  /** null while the second city is being chosen */
  second: CompareCity | null
  units: Units
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  onClose: () => void
  onRemoveSecond: () => void
  choices: FavoriteCity[]
  onChoose: (city: FavoriteCity) => void
  /** A new value above 0 moves the focus here: the button pressed is gone (open, choose, remove) */
  focusKey?: number
  t: Translations
}

const degrees = (value: number) => `${Math.round(value)}°`

/** A city with everything loaded */
interface ReadyCity {
  name: string
  weather: WeatherCurrent
  forecast: WeatherDaily
  hourly: WeatherHourly
}

const isReady = (city: CompareCity | null): city is ReadyCity =>
  !!city?.name && !!city.weather && !!city.forecast && !!city.hourly

// The hours of one date (city time) from a forecast
function hoursOf(hourly: WeatherHourly, date: string) {
  const indexes = hourly.time.flatMap((time, i) => (time.startsWith(date) ? [i] : []))
  return {
    time: indexes.map((i) => hourly.time[i]),
    temperature: indexes.map((i) => hourly.temperature_2m[i]),
  }
}

const CHART_STEP = 10
const CHART_MIN_RANGE = 8
const LABEL_EVERY = 6

export function CompareView({
  first,
  second,
  units,
  selectedDayIndex,
  onSelectDay,
  onClose,
  onRemoveSecond,
  choices,
  onChoose,
  focusKey = 0,
  t,
}: CompareViewProps) {
  const clock = useClock()
  const titleId = useId()
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (focusKey > 0) sectionRef.current?.focus({ preventScroll: true })
  }, [focusKey])

  // Escape closes the comparison, unless it is closing something else: the search list, the
  // settings menu (both prevent the default) or the About window, or the focus is in a field
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isPageShortcut(event)) onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])
  const tempUnit = t.temp_units[units.temperature]
  const windUnit = t.wind_units[units.wind]
  const ready = isReady(first) && isReady(second)

  const column = (city: CompareCity, side: Side) => {
    const description =
      city.weather && getWeatherLabel(city.weather.weather_code, t.weather, t.weather_unknown)
    return (
      <div className={`${styles.city} ${styles[side]}`}>
        <div className={styles.cityHead}>
          <span className={styles.dot} aria-hidden />
          <h3 className={styles.cityName}>{city.name ?? <span className={styles.stub} />}</h3>
          {side === 'b' && city.name && (
            <button
              type="button"
              className={styles.remove}
              onClick={onRemoveSecond}
              aria-label={t.compare.remove.replace('{city}', city.name)}
              title={t.compare.remove.replace('{city}', city.name)}
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
        {city.weather ? (
          <>
            <MeteoIcon
              className={styles.icon}
              icon={getWeatherIcon(city.weather.weather_code, city.weather.is_day === 1)}
              alt=""
              aria-hidden
            />
            <p className={styles.temp}>
              {Math.round(city.weather.temperature_2m)}
              {tempUnit}
            </p>
            <p className={styles.description}>{description}</p>
          </>
        ) : city.error ? (
          <p className={styles.error} role="alert">
            {t.errors.fetch_failed}
          </p>
        ) : (
          <div className={styles.loadingBlock} aria-hidden />
        )}
      </div>
    )
  }

  const rows = ready
    ? [
        {
          label: t.compare.high_low,
          a: `${degrees(first.forecast.temperature_2m_max[0])} / ${degrees(first.forecast.temperature_2m_min[0])}`,
          b: `${degrees(second.forecast.temperature_2m_max[0])} / ${degrees(second.forecast.temperature_2m_min[0])}`,
        },
        {
          label: t.feels_like,
          a: `${Math.round(first.weather.apparent_temperature)}${tempUnit}`,
          b: `${Math.round(second.weather.apparent_temperature)}${tempUnit}`,
        },
        {
          label: t.wind,
          a: `${Math.round(first.weather.wind_speed_10m)} ${windUnit}`,
          b: `${Math.round(second.weather.wind_speed_10m)} ${windUnit}`,
        },
        {
          label: t.humidity,
          a: `${first.weather.relative_humidity_2m}%`,
          b: `${second.weather.relative_humidity_2m}%`,
        },
        {
          label: t.compare.precipitation_day,
          a: `${Number((first.forecast.precipitation_sum[0] ?? 0).toFixed(1))} ${t.precipitation_unit}`,
          b: `${Number((second.forecast.precipitation_sum[0] ?? 0).toFixed(1))} ${t.precipitation_unit}`,
        },
      ]
    : []

  let summary = ''
  if (ready) {
    const diff =
      Math.round(second.weather.temperature_2m) - Math.round(first.weather.temperature_2m)
    summary =
      diff === 0
        ? t.compare.same
        : t.compare.warmer
            .replace('{city}', diff > 0 ? second.name : first.name)
            .replace('{n}', String(Math.abs(diff)))
  }

  return (
    <div className={styles.compare}>
      <section
        ref={sectionRef}
        tabIndex={-1}
        className={`${styles.card} ${styles.now}`}
        aria-labelledby={titleId}
      >
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {t.compare.title} · {t.compare.now}
          </h2>
          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            aria-label={t.compare.close}
            title={t.compare.close}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className={styles.columns}>
          {column(first, 'a')}
          {second ? (
            column(second, 'b')
          ) : (
            <div className={`${styles.city} ${styles.b} ${styles.picker}`}>
              <div className={styles.cityHead}>
                <span className={styles.dot} aria-hidden />
                <h3 className={styles.cityName}>{t.compare.pick}</h3>
              </div>
              <div className={styles.choices}>
                {choices.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    className={styles.choice}
                    onClick={() => onChoose(city)}
                  >
                    {city.name}
                  </button>
                ))}
              </div>
              <p className={styles.hint}>{t.compare.pick_hint}</p>
            </div>
          )}
        </div>
        {ready && (
          <>
            <dl className={styles.rows}>
              {rows.map((row) => (
                <div key={row.label} className={styles.row}>
                  <dd className={styles.valueA}>{row.a}</dd>
                  <dt className={styles.label}>{row.label}</dt>
                  <dd className={styles.valueB}>{row.b}</dd>
                </div>
              ))}
            </dl>
            <p className={styles.summary}>{summary}</p>
          </>
        )}
      </section>

      {ready && (
        <HourlyChart
          first={first}
          second={second}
          date={first.forecast.time[selectedDayIndex]}
          isToday={selectedDayIndex === 0}
          clock={clock}
          t={t}
        />
      )}

      {ready && (
        <DaysCompare
          first={first}
          second={second}
          selectedDayIndex={selectedDayIndex}
          onSelectDay={onSelectDay}
          t={t}
        />
      )}
    </div>
  )
}

function HourlyChart({
  first,
  second,
  date,
  isToday,
  clock,
  t,
}: {
  first: ReadyCity
  second: ReadyCity
  date: string
  isToday: boolean
  clock: ReturnType<typeof useClock>
  t: Translations
}) {
  const a = hoursOf(first.hourly, date)
  const b = hoursOf(second.hourly, date)
  const count = Math.max(a.time.length, b.time.length)
  const width = (count - 1) * CHART_STEP
  // One scale for both lines
  const all = getChartPoints(
    [...a.temperature, ...b.temperature],
    CHART_STEP,
    0,
    15,
    CHART_MIN_RANGE,
  )
  const pointsA = all.slice(0, a.temperature.length)
  const pointsB = all.slice(a.temperature.length).map((p, i) => ({ ...p, x: i * CHART_STEP }))
  const values = [...a.temperature, ...b.temperature]
  const d = new Date(date)
  const dayTitle = isToday
    ? t.today
    : `${t.days_full[d.getUTCDay()]} ${d.getUTCDate()} ${t.months[d.getUTCMonth()]}`

  return (
    <section
      className={`${styles.card} ${styles.hourly}`}
      aria-label={`${t.compare.hourly}, ${dayTitle}`}
    >
      <h2 className={styles.title}>
        {t.compare.hourly} · {dayTitle}
      </h2>
      <div className={styles.legend} aria-hidden>
        <span className={styles.a}>
          <span className={styles.line} />
          {first.name}
        </span>
        <span className={styles.b}>
          <span className={styles.line} />
          {second.name}
        </span>
      </div>
      <div className={styles.chart} aria-hidden>
        <span className={styles.axisMax}>{degrees(Math.max(...values))}</span>
        <span className={styles.axisMin}>{degrees(Math.min(...values))}</span>
        <svg viewBox={`0 0 ${width} 100`} preserveAspectRatio="none" className={styles.svg}>
          <path d={getLinePath(pointsA)} className={styles.pathA} />
          <path d={getLinePath(pointsB)} className={styles.pathB} />
        </svg>
      </div>
      <div className={styles.hours} aria-hidden>
        {a.time.map((time, i) =>
          i % LABEL_EVERY === 0 ? (
            <span key={time} style={{ left: `${(i / (count - 1)) * 100}%` }}>
              {formatHourLabel(time, clock)}
            </span>
          ) : null,
        )}
      </div>
      <table className={styles.visuallyHidden}>
        <tbody>
          {a.time.map((time, i) => (
            <tr key={time}>
              <th>{formatHourLabel(time, clock)}</th>
              <td>
                {first.name} {degrees(a.temperature[i])}
              </td>
              <td>
                {second.name} {b.temperature[i] !== undefined ? degrees(b.temperature[i]) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function DaysCompare({
  first,
  second,
  selectedDayIndex,
  onSelectDay,
  t,
}: {
  first: ReadyCity
  second: ReadyCity
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  t: Translations
}) {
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
    <section className={`${styles.card} ${styles.days}`} aria-label={title}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.dayList}>
        {days.map(({ date, i, j }) => {
          const d = new Date(date)
          const label = i === 0 ? t.today : `${t.days[d.getUTCDay()]} ${d.getUTCDate()}`
          const bar = (forecast: WeatherDaily, k: number, side: Side) => {
            const pos = getRangePosition(
              forecast.temperature_2m_min[k],
              forecast.temperature_2m_max[k],
              scale,
            )
            return (
              <span className={`${styles.bar} ${styles[side]}`}>
                <span style={{ left: `${pos.start}%`, width: `${pos.width}%` }} />
              </span>
            )
          }
          const range = (forecast: WeatherDaily, k: number) =>
            `${degrees(forecast.temperature_2m_min[k])}…${degrees(forecast.temperature_2m_max[k])}`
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
                  <span className={styles.a}>
                    <span className={styles.visuallyHidden}>{first.name} </span>
                    {range(first.forecast, i)}
                  </span>
                  <span className={styles.b}>
                    <span className={styles.visuallyHidden}>, {second.name} </span>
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
