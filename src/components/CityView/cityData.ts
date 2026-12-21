import type {
  Coords,
  WeatherCurrent,
  WeatherDaily,
  WeatherHourly,
  WeatherMinutely15,
  YesterdayHourly,
} from '../../types'
import type { UseWeatherReturn } from '../../hooks/useWeather'

/** The current weather of a city, ready to show: with its name */
export interface CityNow {
  name: string
  weather: WeatherCurrent
  updatedAt: Date
  /** Precipitation for the next 2 hours; null for a saved copy */
  minutely: WeatherMinutely15 | null
  /** A saved copy shown without network */
  offline: boolean
  /** A silent refresh is running */
  refreshing: boolean
}

/** The forecast of a city, ready to show; it doesn't wait for the name */
export interface CityForecast {
  daily: WeatherDaily
  hourly: WeatherHourly
  yesterday: YesterdayHourly | null
  timezone: string
  coords: Coords
}

/** null while the weather or the name loads */
export function toCityNow(report: UseWeatherReturn, name: string | null): CityNow | null {
  const { weather, updatedAt, minutely, fromCache, refreshing, loading } = report
  if (loading || !weather || !name || !updatedAt) return null
  return { name, weather, updatedAt, minutely, offline: fromCache, refreshing }
}

/** null while the weather loads */
export function toCityForecast(
  report: UseWeatherReturn,
  coords: Coords | null,
): CityForecast | null {
  const { forecast, hourly, yesterday, timezone, loading } = report
  if (loading || !forecast || !hourly || !timezone || !coords) return null
  return { daily: forecast, hourly, yesterday, timezone, coords }
}
