import type { EnsembleResponse, TemperatureUnit } from '../types'

/** Daily highs (°C or °F) */
export interface HighRange {
  low: number
  high: number
}

/** The middle 80% of the ensemble's daily highs (°C), by date */
export type HighSpread = Readonly<Record<string, HighRange>>

/** From this difference on (rounded, as on screen) the high is too uncertain for one number */
const MIN_DIFFERENCE: Record<TemperatureUnit, number> = { celsius: 5, fahrenheit: 9 }

/** Where most members of the ensemble put each day's high; days without data are left out */
export function getHighSpread({ daily }: EnsembleResponse): HighSpread {
  // "temperature_2m_max" is the control run, "temperature_2m_max_member01" and on the others
  const members = Object.entries(daily)
    .filter(([name]) => name.startsWith('temperature_2m_max'))
    .map(([, highs]) => highs)

  const spread: Record<string, HighRange> = {}
  daily.time.forEach((date, i) => {
    const highs = members
      .map((member) => member[i])
      .filter((high): high is number => typeof high === 'number')
      .sort((a, b) => a - b)
    if (highs.length === 0) return
    const last = highs.length - 1
    spread[date] = { low: highs[Math.round(last * 0.1)], high: highs[Math.round(last * 0.9)] }
  })
  return spread
}

/**
 * For each day of the forecast, the rounded range its high may fall into; null when the models
 * agree well enough for one number.
 * The forecast comes from other models than the ensemble and can be outside of its spread, which
 * is uncertainty too: the range always includes it. Days past the end of the ensemble are at least
 * as uncertain as its last one, so they get the same spread around their own high.
 */
export function getUncertainHighs(
  forecast: { time: string[]; temperature_2m_max: number[] },
  spread: HighSpread | null,
  unit: TemperatureUnit,
): (HighRange | null)[] {
  const scale = unit === 'celsius' ? 1 : 1.8
  const offset = unit === 'celsius' ? 0 : 32
  let halfWidth: number | null = null

  return forecast.time.map((date, i) => {
    const expected = forecast.temperature_2m_max[i]
    const known = spread?.[date]
    let low: number
    let high: number
    if (known) {
      low = known.low * scale + offset
      high = known.high * scale + offset
      halfWidth = (high - low) / 2
    } else if (halfWidth !== null) {
      low = expected - halfWidth
      high = expected + halfWidth
    } else {
      return null
    }

    const range = {
      low: Math.round(Math.min(low, expected)),
      high: Math.round(Math.max(high, expected)),
    }
    return range.high - range.low >= MIN_DIFFERENCE[unit] ? range : null
  })
}
