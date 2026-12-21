import { useMemo, useRef } from 'react'
import type { Units, WeatherHourly } from '../../types'
import { formatHourLabel, getCityHour, getCurrentHourIndex, getOutdoorTime } from '../../utils'
import type { HourlyEntry, OutdoorReason } from '../../utils'
import { useHorizontalScroll } from '../../hooks/useHorizontalScroll'
import { useClock } from '../../hooks/useTimeFormat'
import { HourCell } from './HourCell'
import type { HourCellTranslations } from './HourCell'
import { HourlyChart } from './HourlyChart'
import { HOUR_CELL_WIDTH } from './hourlyTrack'
import type { HourlyView } from './hourlyView'
import { useTimelineScroll } from './useTimelineScroll'
import a11y from '../../styles/a11y.module.scss'
import styles from './HourlyTimeline.module.scss'

// Hours: a narrower mark of the best time has no room for the reason
const OUTDOOR_REASON_HOURS = 3

export interface HourlyTimelineTranslations extends HourCellTranslations {
  hourly_forecast: string
  outdoor: string
  outdoor_reasons: Record<OutdoorReason, string>
}

interface HourlyTimelineProps {
  /** The hours of the day */
  hours: HourlyEntry[]
  /** The whole forecast, for the best time to be outside */
  hourly: WeatherHourly
  /** The day, "2026-12-20" */
  date: string
  isToday: boolean
  timezone: string
  units: Units
  view: HourlyView
  t: HourlyTimelineTranslations
}

/** The hours of a day in a row that scrolls sideways, with a chart and the best time outside */
export function HourlyTimeline({
  hours,
  hourly,
  date,
  isToday,
  timezone,
  units,
  view,
  t,
}: HourlyTimelineProps) {
  const hourlyScrollRef = useRef<HTMLDivElement>(null)
  const clock = useClock()
  const hourlyOverflow = useHorizontalScroll(hourlyScrollRef, hours.length)
  const currentHourIndex = isToday ? getCurrentHourIndex(hours, timezone) : null

  const now = getCityHour(new Date(), timezone)
  const outdoor = useMemo(
    () => getOutdoorTime(hourly, { date, now, units }),
    [hourly, date, now, units],
  )
  // Cells of the best hours: the first one and the one after the last
  const outdoorStart = outdoor ? hours.findIndex(({ time }) => time === outdoor.start) : -1
  const outdoorEnd = outdoor ? hours.findIndex(({ time }) => time === outdoor.end) : -1
  const outdoorReason = outdoor && t.outdoor_reasons[outdoor.reason]

  useTimelineScroll(hourlyScrollRef, { hours, isToday, timezone, outdoorStart, outdoorEnd })

  return (
    <>
      {outdoor && (
        <p className={a11y.visuallyHidden}>
          {`${t.outdoor}: ${formatHourLabel(outdoor.start, clock)}–${formatHourLabel(outdoor.end, clock)}, ${outdoorReason}`}
        </p>
      )}

      {/* Focusable, so the keyboard can scroll the hours with the arrow keys */}
      <div
        ref={hourlyScrollRef}
        className={styles.hourlyScroll}
        data-fade-start={hourlyOverflow.start || undefined}
        data-fade-end={hourlyOverflow.end || undefined}
        tabIndex={0}
        role="region"
        aria-label={t.hourly_forecast}
      >
        <div
          role="list"
          className={styles.hourlyTrack}
          style={{ gridTemplateColumns: `repeat(${hours.length}, ${HOUR_CELL_WIDTH}px)` }}
        >
          {outdoor && (
            <div
              className={styles.outdoor}
              style={{ gridColumn: `${outdoorStart + 1} / ${outdoorEnd + 1}` }}
              aria-hidden
            >
              {t.outdoor}
              {outdoorEnd - outdoorStart >= OUTDOOR_REASON_HOURS && ` · ${outdoorReason}`}
            </div>
          )}

          <HourlyChart hours={hours} view={view} currentHourIndex={currentHourIndex} />

          {hours.map((hour, i) => (
            <HourCell
              key={hour.time}
              hour={hour}
              index={i}
              view={view}
              isCurrent={currentHourIndex === i}
              isOutdoor={i >= outdoorStart && i < outdoorEnd}
              t={t}
            />
          ))}
        </div>
      </div>
    </>
  )
}
