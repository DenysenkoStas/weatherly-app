import type { WeatherCurrent, WeatherDaily, WeatherHourly, YesterdayHourly } from '../../types'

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

/** Which of the two cities: sets the colour */
export type Side = 'a' | 'b'

/** A city with everything loaded */
export interface ReadyCity {
  name: string
  weather: WeatherCurrent
  forecast: WeatherDaily
  hourly: WeatherHourly
  timezone: string
  yesterday?: YesterdayHourly | null
}

export const isReady = (city: CompareCity | null): city is ReadyCity =>
  !!city?.name && !!city.weather && !!city.forecast && !!city.hourly && !!city.timezone
