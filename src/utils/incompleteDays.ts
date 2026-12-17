import type { WeatherResponse } from '../types'

/**
 * The models may not reach the end of the last day yet: its daily values are null and part of its
 * hours too, which would show up as 0°. Cuts the forecast before the first such day.
 */
export function dropIncompleteDays(data: WeatherResponse): WeatherResponse {
  const days = data.daily.temperature_2m_max?.findIndex((temperature) => temperature === null) ?? -1
  if (days === -1) return data

  const firstDropped = data.daily.time[days]
  // ISO times compare as strings
  const hours = data.hourly.time.filter((time) => time < firstDropped).length

  return {
    ...data,
    daily: cut(data.daily, days),
    hourly: cut(data.hourly, hours),
  }
}

function cut<T extends object>(series: T, length: number): T {
  return Object.fromEntries(
    Object.entries(series).map(([name, values]) => [name, values.slice(0, length)]),
  ) as T
}
