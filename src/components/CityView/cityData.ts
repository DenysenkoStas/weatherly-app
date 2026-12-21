import type {
  Coords,
  WeatherCurrent,
  WeatherDaily,
  WeatherHourly,
  WeatherMinutely15,
  YesterdayHourly,
} from '../../types'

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
