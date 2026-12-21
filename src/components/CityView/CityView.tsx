import { memo, useCallback, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import type { AirQualityResponse, PressureUnit, Translations } from '../../types'
import { getCityHour, getOutfit } from '../../utils'
import type { HighSpread } from '../../utils'
import type { SwipeStop } from '../../utils/swipeStops'
import { useShouldAnimate } from '../../hooks/useMotion'
import { AirQualityCard } from '../AirQualityCard'
import { AirQualityCardSkeleton } from '../AirQualityCardSkeleton'
import { DaysOverview } from '../DaysOverview'
import { DaysOverviewSkeleton } from '../DaysOverviewSkeleton'
import { ForecastCard } from '../ForecastCard'
import { ForecastCardSkeleton } from '../ForecastCardSkeleton'
import { OutfitCard } from '../OutfitCard'
import { OutfitCardSkeleton } from '../OutfitCardSkeleton'
import { RetryButton } from '../RetryButton'
import { SwipeDots } from '../SwipeDots'
import { WeatherCardSkeleton } from '../WeatherCardSkeleton'
import { WeatherDetails } from '../WeatherDetails'
import { WeatherDetailsSkeleton } from '../WeatherDetailsSkeleton'
import { NowCard } from './NowCard'
import type { NowCardProps } from './NowCard'
import type { CityNow } from './cityData'
import layout from '../../styles/layout.module.scss'
import styles from './CityView.module.scss'

interface CityViewProps extends Omit<NowCardProps, 'now' | 't'> {
  now: CityNow | null
  /** Skeletons in place of the current weather and of the forecast */
  loadingNow: boolean
  loadingForecast: boolean
  error: string | null
  /** The error is about the weather, so a refresh may help */
  canRetry: boolean
  airQuality: AirQualityResponse | null
  loadingAirQuality: boolean
  highSpread: HighSpread | null
  pressureUnit: PressureUnit
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  /** Mobile: the current weather is swiped between the location and the favorites */
  swipeRef: RefObject<HTMLDivElement | null>
  /** The location and the favorites, for the dots under the current weather; null without a place */
  swipeStops: SwipeStop[] | null
  swipeIndex: number
  t: Translations
}

/**
 * All the cards of one city, or their skeletons while it loads. Memoized: a search in the header
 * or a new theme renders the app but changes nothing here, so keep the props stable
 */
export const CityView = memo(function CityView({
  now,
  forecast,
  loadingNow,
  loadingForecast,
  error,
  canRetry,
  airQuality,
  loadingAirQuality,
  units,
  pressureUnit,
  highSpread,
  selectedDayIndex,
  onSelectDay,
  swipeRef,
  swipeStops,
  swipeIndex,
  t,
  ...nowCardProps
}: CityViewProps) {
  const forecastRef = useRef<HTMLDivElement>(null)
  const outfitRef = useRef<HTMLElement>(null)
  const scrollBehavior: ScrollBehavior = useShouldAnimate() ? 'smooth' : 'auto'

  // A day picked in the overview: show its hours in the forecast card, focus on its tab
  const handleOverviewSelect = useCallback(
    (index: number) => {
      onSelectDay(index)
      document.getElementById(`forecast-day-${index}`)?.focus({ preventScroll: true })
      forecastRef.current?.scrollIntoView({ block: 'nearest', behavior: scrollBehavior })
    },
    [scrollBehavior, onSelectDay],
  )

  // "More" in the day summary: on to the card of what to wear, which takes the focus
  const handleOutfitDetails = useCallback(() => {
    const card = outfitRef.current
    if (!card) return
    card.focus({ preventScroll: true })
    card.scrollIntoView({ block: 'nearest', behavior: scrollBehavior })
  }, [scrollBehavior])

  const tWithUnits = useMemo(
    () => ({
      ...t,
      temp_unit: t.temp_units[units.temperature],
      wind_unit: t.wind_units[units.wind],
      weather: t.weather as Record<number, string>,
    }),
    [t, units],
  )

  // For the selected day, from the current hour for today; none after the evening
  const outfit =
    forecast &&
    getOutfit(forecast.hourly, {
      date: forecast.daily.time[selectedDayIndex],
      now: getCityHour(new Date(), forecast.timezone),
      units,
    })

  // The message has no cards next to it: centred on the page, not in the left column
  const isErrorOnly = !!error && !loadingNow && !loadingForecast && !now && !forecast

  return (
    <main className={layout.layout}>
      <div className={`${styles.main}${isErrorOnly ? ` ${styles.wide}` : ''}`}>
        {error && (
          <div className={styles.error}>
            <p role="alert">{t.errors[error as keyof typeof t.errors]}</p>
            {canRetry && <RetryButton onClick={nowCardProps.onRefresh} label={t.retry} />}
          </div>
        )}

        <div ref={swipeRef} className={styles.swipe}>
          {loadingNow && <WeatherCardSkeleton />}
          {now && (
            <NowCard now={now} forecast={forecast} units={units} t={tWithUnits} {...nowCardProps} />
          )}
        </div>
        {swipeStops && (loadingNow || now) && <SwipeDots stops={swipeStops} index={swipeIndex} />}
      </div>

      <div ref={forecastRef} className={styles.aside}>
        {loadingForecast && <ForecastCardSkeleton />}
        {forecast && (
          <ForecastCard
            forecast={forecast.daily}
            hourly={forecast.hourly}
            timezone={forecast.timezone}
            coords={forecast.coords}
            units={units}
            highSpread={highSpread}
            selectedDayIndex={selectedDayIndex}
            onSelectDay={onSelectDay}
            outfit={outfit}
            onOutfitDetails={handleOutfitDetails}
            t={tWithUnits}
          />
        )}
      </div>

      {(loadingNow || now) && (
        <div className={styles.wide}>
          {loadingNow && <WeatherDetailsSkeleton t={t} />}
          {now && (
            <WeatherDetails
              weather={now.weather}
              sun={
                forecast && {
                  sunrise: forecast.daily.sunrise[0],
                  sunset: forecast.daily.sunset[0],
                  daylightDuration: forecast.daily.daylight_duration[0],
                }
              }
              pressureUnit={pressureUnit}
              t={tWithUnits}
            />
          )}
        </div>
      )}

      {(loadingForecast || forecast) && (
        <div className={styles.wide}>
          {loadingForecast && <DaysOverviewSkeleton />}
          {forecast && (
            <DaysOverview
              forecast={forecast.daily}
              unit={units.temperature}
              current={now && now.weather.temperature_2m}
              highSpread={highSpread}
              selectedDayIndex={selectedDayIndex}
              onSelectDay={handleOverviewSelect}
              t={tWithUnits}
            />
          )}
        </div>
      )}

      {(loadingForecast || outfit) && (
        <div className={styles.wide}>
          {loadingForecast && <OutfitCardSkeleton />}
          {forecast && outfit && (
            <OutfitCard
              ref={outfitRef}
              outfit={outfit}
              date={forecast.daily.time[selectedDayIndex]}
              isToday={selectedDayIndex === 0}
              t={tWithUnits}
            />
          )}
        </div>
      )}

      {(loadingNow || (now && loadingAirQuality)) && (
        <div className={styles.wide}>
          <AirQualityCardSkeleton />
        </div>
      )}

      {now && airQuality && (
        <div className={styles.wide}>
          <AirQualityCard airQuality={airQuality} t={t} />
        </div>
      )}
    </main>
  )
})
