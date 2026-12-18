import type { en, uk } from '../locales'

export type Language = 'en' | 'uk'
export type Theme = 'light' | 'dark'
/** Icon animation: `auto` follows the system reduced-motion setting */
export type Motion = 'auto' | 'on' | 'off'
/** Clock for the times on screen: `auto` follows the app language */
export type TimeFormat = 'auto' | '12h' | '24h'
export type TemperatureUnit = 'celsius' | 'fahrenheit'
export type WindUnit = 'ms' | 'kmh'
/** Shown only: the API always answers in hPa */
export type PressureUnit = 'hpa' | 'mmhg'

export interface Units {
  temperature: TemperatureUnit
  wind: WindUnit
}
export type Translations = typeof en | typeof uk

export interface Coords {
  lat: number
  lon: number
}

export interface AirQualityCurrent {
  european_aqi: number | null
  pm2_5: number | null
  pm10: number | null
}

export interface AirQualityHourly {
  time: string[]
  european_aqi: (number | null)[]
  // Grains/m³. Pollen is only modelled for Europe and is null elsewhere
  alder_pollen: (number | null)[]
  birch_pollen: (number | null)[]
  grass_pollen: (number | null)[]
  mugwort_pollen: (number | null)[]
  olive_pollen: (number | null)[]
  ragweed_pollen: (number | null)[]
}

export interface AirQualityResponse {
  timezone: string
  current: AirQualityCurrent
  hourly: AirQualityHourly
}

/** One place and period of the weather archive */
export interface ArchiveResponse {
  daily: {
    temperature_2m_max: (number | null)[]
  }
}

/** Daily highs of every ensemble member: `temperature_2m_max`, `temperature_2m_max_member01`, … */
export interface EnsembleResponse {
  daily: { time: string[] } & Record<string, (number | string | null)[]>
}

export interface FavoriteCity {
  id: string
  name: string
  latitude: number
  longitude: number
}

export interface GeoResult {
  id: number
  name: string
  country: string
  country_code: string
  admin1?: string
  latitude: number
  longitude: number
  population?: number
}

export interface GeoResponse {
  results?: GeoResult[]
}

export interface WeatherCurrent {
  time: string
  temperature_2m: number
  apparent_temperature: number
  relative_humidity_2m: number
  wind_speed_10m: number
  wind_direction_10m: number
  wind_gusts_10m: number
  pressure_msl: number
  /** Meters */
  visibility: number
  uv_index: number
  is_day: number
  weather_code: number
}

export interface WeatherDaily {
  time: string[]
  weather_code: number[]
  temperature_2m_max: number[]
  temperature_2m_min: number[]
  sunrise: string[]
  sunset: string[]
  daylight_duration: number[]
  // null when the model has no probability for that day
  precipitation_probability_max: (number | null)[]
  uv_index_max: (number | null)[]
  // mm of water, snow included
  precipitation_sum: (number | null)[]
  wind_speed_10m_max: (number | null)[]
  wind_gusts_10m_max: (number | null)[]
}

export interface WeatherHourly {
  time: string[]
  temperature_2m: number[]
  apparent_temperature: number[]
  wind_speed_10m: number[]
  wind_direction_10m: number[]
  // The strongest gust of the hour before the time
  wind_gusts_10m: (number | null)[]
  // mm over the hour before the time
  precipitation: number[]
  // cm of fresh snow over the hour before the time
  snowfall: (number | null)[]
  weather_code: number[]
  precipitation_probability: number[]
  uv_index: (number | null)[]
  is_day: number[]
}

/** Precipitation by 15 minutes; each value is the sum of the 15 minutes before its time */
export interface WeatherMinutely15 {
  time: string[]
  // mm of water, snow included
  precipitation: (number | null)[]
  // cm of fresh snow
  snowfall: (number | null)[]
}

/** Hours of the day before today (from `past_days=1`) */
export type YesterdayHourly = Pick<WeatherHourly, 'time' | 'temperature_2m' | 'precipitation'>

export interface WeatherResponse {
  timezone: string
  current: WeatherCurrent
  daily: WeatherDaily
  hourly: WeatherHourly
  minutely_15: WeatherMinutely15
}

/** A Meteocons icon: animated, and a still copy for when motion is off */
export interface IconSources {
  animated: string
  still: string
}
