import type { ArchiveResponse, TemperatureUnit } from '../types'

/** The climate normal is an average over these 30 years (the WMO reference period) */
const FIRST_YEAR = 1991
const YEARS = 30
/** Days before and after the date that count too: 30 single days would still be too noisy */
const WINDOW = 7
/** From this difference on the day is worth a note; below it, it may be just the models' mismatch */
const MIN_DIFFERENCE: Record<TemperatureUnit, number> = { celsius: 3, fahrenheit: 5 }

/**
 * Archive days for the normals of a whole month ("2026-12"): in each year the month with a week
 * around it. Always 45 days, so a date has the same place in every year, leap or not.
 */
export function getArchivePeriods(month: string): { start: string; end: string }[] {
  const monthIndex = Number(month.slice(5, 7)) - 1
  return Array.from({ length: YEARS }, (_, i) => {
    const day = (n: number) =>
      new Date(Date.UTC(FIRST_YEAR + i, monthIndex, n)).toISOString().slice(0, 10)
    return { start: day(1 - WINDOW), end: day(31 + WINDOW) }
  })
}

/** Average daily high for the date (°C), from the archive of its month */
export function getNormalHigh(archive: ArchiveResponse[], date: string): number | null {
  // The month starts after WINDOW days, so this is WINDOW days before the date
  const from = Number(date.slice(8, 10)) - 1
  const highs = archive
    .flatMap((year) => year.daily.temperature_2m_max.slice(from, from + 2 * WINDOW + 1))
    .filter((high) => high !== null)
  return highs.length ? highs.reduce((sum, high) => sum + high, 0) / highs.length : null
}

export interface NormalComparison {
  /** Rounded like the temperatures on screen: the day's high minus the normal one */
  difference: number
  high: number
  normalHigh: number
}

/** The day's high against the normal one (°C); null when the day is close to normal */
export function compareWithNormal(
  high: number,
  normalCelsius: number | null,
  unit: TemperatureUnit,
): NormalComparison | null {
  if (normalCelsius === null) return null

  const normalHigh = Math.round(unit === 'celsius' ? normalCelsius : normalCelsius * 1.8 + 32)
  const difference = Math.round(high) - normalHigh
  if (Math.abs(difference) < MIN_DIFFERENCE[unit]) return null

  return { difference, high: Math.round(high), normalHigh }
}
