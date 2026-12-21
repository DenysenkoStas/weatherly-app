import type { HourlyEntry } from '../../utils'

/** What the hours show */
export const HOURLY_VIEWS = ['temperature', 'feels_like', 'wind', 'precipitation'] as const
export type HourlyView = (typeof HOURLY_VIEWS)[number]

export const getHourlyValue: Record<HourlyView, (hour: HourlyEntry) => number> = {
  temperature: (hour) => hour.temperature,
  feels_like: (hour) => hour.feelsLike,
  wind: (hour) => hour.windSpeed,
  precipitation: (hour) => hour.precipitation,
}
