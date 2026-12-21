import { useId, useMemo } from 'react'
import { getAreaPath, getBarHeights, getChartPoints, getLinePath } from '../../utils'
import type { HourlyEntry } from '../../utils'
import { getHourlyValue } from './hourlyView'
import type { HourlyView } from './hourlyView'
import { HOUR_CELL_GAP, HOUR_CELL_WIDTH, HOUR_STEP } from './hourlyTrack'
import styles from './HourlyChart.module.scss'

// Minimum span of the chart scale, so small changes stay gentle slopes
const CHART_MIN_RANGE: Record<Exclude<HourlyView, 'precipitation'>, number> = {
  temperature: 8,
  feels_like: 8,
  wind: 5,
}
// mm: the precipitation bars fill the chart from this amount up
const PRECIPITATION_MIN_SCALE = 1
const BAR_WIDTH = 24

interface HourlyChartProps {
  hours: HourlyEntry[]
  view: HourlyView
  /** null on the other days */
  currentHourIndex: number | null
}

/** Behind the hours: a line, or bars for the precipitation */
export function HourlyChart({ hours, view, currentHourIndex }: HourlyChartProps) {
  const gradientId = `chart-fill-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const trackWidth = hours.length * HOUR_STEP - HOUR_CELL_GAP
  const values = useMemo(() => hours.map(getHourlyValue[view]), [hours, view])
  const chartPoints = useMemo(
    () =>
      getChartPoints(
        values,
        HOUR_STEP,
        HOUR_CELL_WIDTH / 2,
        15,
        view === 'precipitation' ? 0 : CHART_MIN_RANGE[view],
      ),
    [values, view],
  )
  const barHeights = useMemo(
    () => (view === 'precipitation' ? getBarHeights(values, PRECIPITATION_MIN_SCALE) : []),
    [values, view],
  )

  return (
    <div className={styles.chart} aria-hidden>
      <svg
        className={styles.chartSvg}
        width={trackWidth}
        viewBox={`0 0 ${trackWidth} 100`}
        preserveAspectRatio="none"
      >
        {view === 'precipitation' ? (
          chartPoints.map((point, i) => (
            <rect
              key={hours[i].time}
              className={`${styles.chartBar} ${currentHourIndex === i ? styles.chartBarCurrent : ''}`}
              x={point.x - BAR_WIDTH / 2}
              y={100 - barHeights[i]}
              width={BAR_WIDTH}
              height={barHeights[i]}
            />
          ))
        ) : (
          <>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" className={styles.chartFillTop} />
                <stop offset="100%" className={styles.chartFillBottom} />
              </linearGradient>
            </defs>
            <path d={getAreaPath(chartPoints)} fill={`url(#${gradientId})`} />
            <path
              d={getLinePath(chartPoints)}
              className={styles.chartLine}
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </svg>
      {view !== 'precipitation' &&
        chartPoints.map((point, i) => (
          <span
            key={hours[i].time}
            className={`${styles.chartDot} ${currentHourIndex === i ? styles.chartDotCurrent : ''}`}
            style={{ left: point.x, top: `${point.y}%` }}
          />
        ))}
    </div>
  )
}
