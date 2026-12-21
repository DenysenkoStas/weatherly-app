import { useMemo, useState } from 'react'
import type { Coords, Units, WeatherDaily, WeatherHourly } from '../../types'
import {
  formatDayOfMonth,
  getHourlyForDay,
  getPrecipitationMapUrl,
  getUncertainHighs,
} from '../../utils'
import type { HighSpread, Outfit } from '../../utils'
import { SegmentedControl } from '../SegmentedControl'
import { DaySummary } from './DaySummary'
import type { DaySummaryTranslations } from './DaySummary'
import { DayTabs } from './DayTabs'
import type { DayTabsTranslations } from './DayTabs'
import { HourlyTimeline } from './HourlyTimeline'
import type { HourlyTimelineTranslations } from './HourlyTimeline'
import { HOURLY_VIEWS } from './hourlyView'
import type { HourlyView } from './hourlyView'
import styles from './ForecastCard.module.scss'

interface ForecastCardTranslations
  extends DaySummaryTranslations, DayTabsTranslations, HourlyTimelineTranslations {
  days_full: readonly string[]
  months: readonly string[]
  hourly_view: string
  hourly_views: Record<HourlyView, string>
  forecast: string
}

interface ForecastCardProps {
  forecast: WeatherDaily
  hourly: WeatherHourly
  timezone: string
  /** The city, for the link to the precipitation map */
  coords: Coords
  /** Units of the forecast */
  units: Units
  /** How far apart the models put the daily highs; null when unknown */
  highSpread: HighSpread | null
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  /** What to wear on the selected day */
  outfit: Outfit | null
  onOutfitDetails: () => void
  t: ForecastCardTranslations
}

export function ForecastCard({
  forecast,
  hourly,
  timezone,
  coords,
  units,
  highSpread,
  selectedDayIndex,
  onSelectDay,
  outfit,
  onOutfitDetails,
  t,
}: ForecastCardProps) {
  // Stays when another day is picked
  const [view, setView] = useState<HourlyView>('temperature')

  const isToday = selectedDayIndex === 0
  const selectedDate = forecast.time[selectedDayIndex]
  const hours = useMemo(() => getHourlyForDay(hourly, selectedDate), [hourly, selectedDate])
  const dayLabel = isToday ? t.today : t.days_full[new Date(selectedDate).getUTCDay()]
  const dateLabel = formatDayOfMonth(selectedDate, t)

  const uncertainHighs = useMemo(
    () => getUncertainHighs(forecast, highSpread, units.temperature),
    [forecast, highSpread, units.temperature],
  )

  // Wind and precipitation have no unit in the cells: it is named next to the date
  const viewUnit =
    view === 'wind' ? t.wind_unit : view === 'precipitation' ? t.precipitation_unit : null

  return (
    <section className={styles.card} aria-label={t.forecast}>
      <DayTabs
        forecast={forecast}
        uncertainHighs={uncertainHighs}
        selectedDayIndex={selectedDayIndex}
        onSelectDay={onSelectDay}
        t={t}
      />

      {hours.length > 0 && (
        <div
          id="forecast-hourly-panel"
          role="tabpanel"
          aria-labelledby={`forecast-day-${selectedDayIndex}`}
          className={styles.hourlySection}
        >
          <div className={styles.hourlyHeader}>
            <h2 className={styles.hourlyHeading}>
              {dayLabel}
              <span className={styles.hourlyDate}>
                {dateLabel}
                {viewUnit && ` · ${viewUnit}`}
              </span>
            </h2>

            <SegmentedControl
              compact
              className={styles.views}
              legend={t.hourly_view}
              options={HOURLY_VIEWS}
              value={view}
              labels={t.hourly_views}
              onChange={setView}
            />
          </div>

          <DaySummary
            forecast={forecast}
            dayIndex={selectedDayIndex}
            uncertainHigh={uncertainHighs[selectedDayIndex]}
            mapUrl={getPrecipitationMapUrl(coords, isToday ? undefined : selectedDate, timezone)}
            outfit={outfit}
            onOutfitDetails={onOutfitDetails}
            t={t}
          />

          <HourlyTimeline
            hours={hours}
            hourly={hourly}
            date={selectedDate}
            isToday={isToday}
            timezone={timezone}
            units={units}
            view={view}
            t={t}
          />
        </div>
      )}
    </section>
  )
}
