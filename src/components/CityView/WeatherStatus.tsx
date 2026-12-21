import type { TemperatureUnit, Translations } from '../../types'
import { getWeatherLabel } from '../../utils'
import type { CityNow } from './cityData'
import a11y from '../../styles/a11y.module.scss'

interface WeatherStatusProps {
  loading: boolean
  now: CityNow | null
  unit: TemperatureUnit
  t: Translations
}

/**
 * Read out by screen readers whenever it changes: loading, then the weather of the new place.
 * Stays on the page all the time: a new live region would not be announced
 */
export function WeatherStatus({ loading, now, unit, t }: WeatherStatusProps) {
  let status = ''
  if (loading) status = t.loading_weather
  else if (now) {
    status = [
      now.name,
      `${Math.round(now.weather.temperature_2m)}${t.temp_units[unit]}`,
      getWeatherLabel(now.weather.weather_code, t.weather, t.weather_unknown),
      now.offline && t.offline,
    ]
      .filter(Boolean)
      .join(', ')
  }

  return (
    <p className={a11y.visuallyHidden} role="status">
      {status}
    </p>
  )
}
