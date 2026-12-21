import type { Translations, Units } from '../../types'
import {
  compareWithNormal,
  compareWithYesterday,
  getAlerts,
  getCityHour,
  getNowcast,
  getWeatherLabel,
} from '../../utils'
import { useShare } from '../../hooks/useShare'
import { WeatherCard } from '../WeatherCard'
import type { CityForecast, CityNow } from './cityData'

export interface NowCardProps {
  now: CityNow
  forecast: CityForecast | null
  /** Units of the data */
  units: Units
  /** The usual high for today's date, °C; null when unknown */
  normalHigh: number | null
  isFavorite: boolean
  onToggleFavorite: () => void
  onRefresh: () => void
  onCompare: () => void
  compareButtonId: string
  t: Translations & { temp_unit: string; wind_unit: string }
}

/** The current weather with all that is worked out from the forecast: comparisons, alerts */
export function NowCard({
  now,
  forecast,
  units,
  normalHigh,
  isFavorite,
  onToggleFavorite,
  onRefresh,
  onCompare,
  compareButtonId,
  t,
}: NowCardProps) {
  const { name, weather } = now
  const { share, copied } = useShare()
  const description = getWeatherLabel(weather.weather_code, t.weather, t.weather_unknown)

  const alerts = forecast
    ? getAlerts(forecast.hourly, {
        yesterday: forecast.yesterday,
        now: getCityHour(new Date(), forecast.timezone),
        units,
        latitude: forecast.coords.lat,
      })
    : []

  const handleShare = () => {
    void share({
      title: document.title,
      text: `${name}: ${Math.round(weather.temperature_2m)}${t.temp_unit}, ${description.toLowerCase()}`,
      url: window.location.href,
    })
  }

  return (
    <WeatherCard
      city={name}
      weather={weather}
      description={description}
      updatedAt={now.updatedAt}
      isFavorite={isFavorite}
      offline={now.offline}
      comparison={
        forecast && compareWithYesterday(weather.time, weather.temperature_2m, forecast.yesterday)
      }
      normal={
        forecast &&
        compareWithNormal(forecast.daily.temperature_2m_max[0], normalHigh, units.temperature)
      }
      nowcast={getNowcast(now.minutely)}
      alerts={alerts}
      refreshing={now.refreshing}
      onRefresh={onRefresh}
      onShare={handleShare}
      shareCopied={copied}
      compareButtonId={compareButtonId}
      onCompare={onCompare}
      onToggleFavorite={onToggleFavorite}
      t={t}
    />
  )
}
