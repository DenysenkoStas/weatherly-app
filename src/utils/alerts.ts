import type { Units, WeatherHourly, YesterdayHourly } from '../types'
import { SNOW_CM_PER_MM } from './nowcast'

/** From the most to the least important: the order in which they are picked for the card */
const KINDS = ['ice', 'gusts', 'thunderstorm', 'snow', 'rain', 'cold', 'heat', 'frost'] as const
export type AlertKind = (typeof KINDS)[number]

export interface AlertTime {
  /** Local time of the city, "2026-12-17T19:00" */
  time: string
  /** 0 is today, 1 is tomorrow */
  day: number
}

export interface WeatherAlert {
  kind: AlertKind
  /** Null when it is already happening */
  start: AlertTime | null
  /** Null when it goes on after the two days, or is ahead and lasts for a day or longer */
  end: AlertTime | null
  /** The strongest gust, in the units of the forecast */
  gusts?: number
}

interface AlertOptions {
  yesterday: YesterdayHourly | null
  /** The current hour in the city, "2026-12-17T14:00" */
  now: string
  /** Units of the forecast */
  units: Units
  latitude: number
}

const HOURS_AHEAD = 48
const MAX_ALERTS = 2
// A shorter break doesn't split a hazard in two
const MAX_BREAK_HOURS = 3

// Gusts, rain and snow: the yellow level of the Ukrainian Hydrometeorological Center
// (https://www.meteo.gov.ua/f/attns-krit.pdf), severe gusts: the orange one.
// Its levels for cold and heat (-30°, 40°) are too rare to be useful
const GUSTS_MS = 15
const SEVERE_GUSTS_MS = 25
const RAIN_MM = 15
const SNOW_MM = 7
const HEAVY_PRECIPITATION_HOURS = 12
const COLD_C = -20
const HEAT_C = 35

// Wet ground freezes: below this temperature, within hours after rain or melting snow
const REFREEZE_C = -1
const REFREEZE_HOURS = 6
const WET_GROUND_MM = 0.2

// The ground gets colder than the air at 2 m, where the temperature is forecast
const FROST_C = 2
// Frost matters in the growing season, where the days are warm enough for plants
const FROST_DAY_C = 5
const FROST_DAY_HOURS = 12

const FREEZING_RAIN_CODES = [56, 57, 66, 67]
const THUNDERSTORM_CODE = 95

interface Run {
  start: number
  /** Exclusive */
  end: number
}

function findRuns(flags: boolean[]): Run[] {
  const runs: Run[] = []
  flags.forEach((flag, hour) => {
    if (!flag) return
    const last = runs.at(-1)
    if (last && hour - last.end <= MAX_BREAK_HOURS) last.end = hour + 1
    else runs.push({ start: hour, end: hour + 1 })
  })
  return runs
}

/** The wet hours of every stretch that brings at least `limit` mm */
function findHeavy(amounts: number[], limit: number): boolean[] {
  const heavy = amounts.map(() => false)
  amounts.forEach((_, start) => {
    const stretch = amounts.slice(start, start + HEAVY_PRECIPITATION_HOURS)
    const sum = stretch.reduce((total, amount) => total + amount, 0)
    // Tenths of a mm add up with a floating point error
    if (Math.round(sum * 10) / 10 < limit) return
    stretch.forEach((amount, i) => {
      if (amount > 0) heavy[start + i] = true
    })
  })
  return heavy
}

function isGrowingSeason(time: string, latitude: number): boolean {
  const month = Number(time.slice(5, 7))
  return latitude >= 0 ? month >= 4 && month <= 10 : month >= 10 || month <= 4
}

/** Up to two most important hazards of the next 48 hours, in the order they start */
export function getAlerts(
  hourly: WeatherHourly,
  { yesterday, now, units, latitude }: AlertOptions,
): WeatherAlert[] {
  const current = hourly.time.indexOf(now)
  if (current === -1) return []

  // The forecast comes in the chosen units: bring the limits to them
  const degrees = (celsius: number) =>
    units.temperature === 'fahrenheit' ? (celsius * 9) / 5 + 32 : celsius
  const speed = (ms: number) => (units.wind === 'kmh' ? ms * 3.6 : ms)

  // Negative indexes reach into yesterday
  const temperatureAt = (i: number) =>
    i < 0 ? yesterday?.temperature_2m.at(i) : hourly.temperature_2m[i]
  const precipitationAt = (i: number) =>
    (i < 0 ? yesterday?.precipitation.at(i) : hourly.precipitation[i]) ?? 0

  const isColder = (i: number, celsius: number) =>
    (temperatureAt(i) ?? Infinity) <= degrees(celsius)
  const isWarmer = (i: number, celsius: number) =>
    (temperatureAt(i) ?? -Infinity) >= degrees(celsius)

  const isRefreezing = (i: number) =>
    isColder(i, REFREEZE_C) &&
    Array.from({ length: REFREEZE_HOURS + 1 }, (_, back) => i - back).some(
      (hour) => precipitationAt(hour) >= WET_GROUND_MM && !isColder(hour, 0),
    )
  const isFrost = (i: number) =>
    isColder(i, FROST_C) &&
    isGrowingSeason(hourly.time[i], latitude) &&
    Array.from({ length: FROST_DAY_HOURS * 2 + 1 }, (_, n) => i - FROST_DAY_HOURS + n).some(
      (hour) => isWarmer(hour, FROST_DAY_C),
    )

  // Hour by hour from the current one. Temperatures are for the start of an hour; the rest describes
  // the hour before its time, so it is read from the next value
  const hours = Array.from({ length: HOURS_AHEAD }, (_, hour) => current + hour)
  const gusts = hours.map((i) => hourly.wind_gusts_10m[i + 1] ?? 0)
  const codes = hours.map((i) => hourly.weather_code[i + 1] ?? 0)
  const snow = hours.map((i) => (hourly.snowfall[i + 1] ?? 0) / SNOW_CM_PER_MM)
  const rain = hours.map((i, hour) => {
    const water = precipitationAt(i + 1) - snow[hour]
    // Less than a rounding error of the two values
    return water < 0.05 ? 0 : water
  })

  const flags: Record<AlertKind, boolean[]> = {
    ice: hours.map((i, hour) => FREEZING_RAIN_CODES.includes(codes[hour]) || isRefreezing(i)),
    gusts: gusts.map((value) => value >= speed(GUSTS_MS)),
    thunderstorm: codes.map((code) => code >= THUNDERSTORM_CODE),
    snow: findHeavy(snow, SNOW_MM),
    rain: findHeavy(rain, RAIN_MM),
    cold: hours.map((i) => isColder(i, COLD_C)),
    heat: hours.map((i) => isWarmer(i, HEAT_C)),
    frost: hours.map(isFrost),
  }

  const getMaxGusts = ({ start, end }: Run) => Math.max(...gusts.slice(start, end))
  const isSevere = (run: Run) => getMaxGusts(run) >= speed(SEVERE_GUSTS_MS)

  const found = KINDS.flatMap((kind) => {
    const runs = findRuns(flags[kind])
    // The nearest one, unless much stronger gusts come later
    const run = (kind === 'gusts' && runs.find(isSevere)) || runs[0]
    return run ? [{ kind, run }] : []
  })

  const today = Date.parse(now.slice(0, 10))
  // The day of an end is the day of its last hour: midnight still belongs to the evening
  const getTime = (hour: number, dayHour = hour): AlertTime | null => {
    const time = hourly.time[current + hour]
    if (!time) return null
    const date = Date.parse(hourly.time[current + dayHour].slice(0, 10))
    return { time, day: Math.round((date - today) / 86_400_000) }
  }

  return found
    .slice(0, MAX_ALERTS)
    .sort((a, b) => a.run.start - b.run.start)
    .map(({ kind, run }) => {
      const { start, end } = run
      const isLong = end === HOURS_AHEAD || (start > 0 && end - start >= 24)
      return {
        kind,
        start: start === 0 ? null : getTime(start),
        end: isLong ? null : getTime(end, end - 1),
        ...(kind === 'gusts' && { gusts: getMaxGusts(run) }),
      }
    })
}
