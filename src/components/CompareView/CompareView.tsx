import { useEffect, useId, useRef, useState } from 'react'
import type {
  FavoriteCity,
  Translations,
  Units,
  WeatherCurrent,
  WeatherDaily,
  WeatherHourly,
  YesterdayHourly,
} from '../../types'
import {
  formatClock,
  formatHourLabel,
  getChartPoints,
  getCompareHours,
  getLinePath,
  getRangePosition,
  getWeatherLabel,
  haveDifferentClocks,
} from '../../utils'
import type { CompareTimeMode } from '../../utils'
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
  /** IANA time zone of the forecast; null while it loads */
  timezone: string | null
  /** Yesterday's hours: a city a day ahead (Tokyo against Kyiv) is still on the other's today */
  yesterday?: YesterdayHourly | null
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
  timezone: string
  yesterday?: YesterdayHourly | null
}

// Yesterday's and the forecast's hours together
const hoursOf = (city: ReadyCity) => ({
  time: [...(city.yesterday?.time ?? []), ...city.hourly.time],
  temperature: [...(city.yesterday?.temperature_2m ?? []), ...city.hourly.temperature_2m],
  timeZone: city.timezone,
})

const isReady = (city: CompareCity | null): city is ReadyCity =>
  !!city?.name && !!city.weather && !!city.forecast && !!city.hourly && !!city.timezone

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
  // Kept while the comparison is open, also when the day or the second city changes
  const [timeMode, setTimeMode] = useState<CompareTimeMode>('local')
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
          timeMode={timeMode}
          onTimeModeChange={setTimeMode}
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
  timeMode,
  onTimeModeChange,
  clock,
  t,
}: {
  first: ReadyCity
  second: ReadyCity
  date: string
  isToday: boolean
  timeMode: CompareTimeMode
  onTimeModeChange: (mode: CompareTimeMode) => void
  clock: ReturnType<typeof useClock>
  t: Translations
}) {
  const modeName = useId()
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
  const d = new Date(date)
  const dayTitle = isToday
    ? t.today
    : `${t.days_full[d.getUTCDay()]} ${d.getUTCDate()} ${t.months[d.getUTCMonth()]}`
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
      className={`${styles.card} ${styles.hourly}`}
      aria-label={`${t.compare.hourly}, ${dayTitle}`}
    >
      <div className={styles.hourlyHead}>
        <h2 className={styles.title}>
          {t.compare.hourly} · {dayTitle}
        </h2>
        {canSwitch && (
          <fieldset className={styles.modes}>
            <legend className={styles.visuallyHidden}>{t.compare.time_mode}</legend>
            {(['local', 'same'] as const).map((option) => (
              <label key={option} className={styles.mode}>
                <input
                  className={styles.modeInput}
                  type="radio"
                  name={modeName}
                  value={option}
                  checked={mode === option}
                  onChange={() => onTimeModeChange(option)}
                />
                <span className={styles.modeLabel}>{t.compare.time_modes[option]}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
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
      <div className={`${styles.hours} ${showSecondHours ? styles.a : ''}`} aria-hidden>
        {hours.time.map((time, i) => (i % LABEL_EVERY === 0 ? label(time, i) : null))}
      </div>
      {showSecondHours && (
        <div className={`${styles.hours} ${styles.b}`} aria-hidden>
          {hours.timeB?.map((time, i) => (i % LABEL_EVERY === 0 ? label(time, i) : null))}
        </div>
      )}
      <table className={styles.visuallyHidden}>
        <tbody>
          {hours.time.map((time, i) => {
            const value = hours.b[i]
            const timeB = hours.timeB?.[i]
            return (
              <tr key={time}>
                <th>{formatHourLabel(time, clock)}</th>
                <td>
                  {first.name} {hours.a[i] !== null ? degrees(hours.a[i]) : '—'}
                </td>
                <td>
                  {second.name}
                  {timeB && ` ${hourLabel(timeB)}`}{' '}
                  {value !== null && value !== undefined ? degrees(value) : '—'}
                </td>
              </tr>
            )
          })}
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
