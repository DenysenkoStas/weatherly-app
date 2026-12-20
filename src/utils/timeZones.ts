// City times are "YYYY-MM-DDTHH:MM" strings with no zone, as Open-Meteo gives them with
// `timezone=auto`; these helpers move between them and UTC moments

const formatters = new Map<string, Intl.DateTimeFormat>()

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    formatters.set(timeZone, formatter)
  }
  return formatter
}

/** The offset of a time zone from UTC at a moment, in minutes: "GMT+02:00" → 120 */
export function getOffsetMinutes(timeZone: string, date: Date): number {
  const name =
    getFormatter(timeZone)
      .formatToParts(date)
      .find((part) => part.type === 'timeZoneName')?.value ?? 'GMT'
  const match = name.match(/([+-])(\d{2}):(\d{2})/)
  if (!match) return 0
  const minutes = Number(match[2]) * 60 + Number(match[3])
  return match[1] === '-' ? -minutes : minutes
}

const pad = (n: number) => String(n).padStart(2, '0')

// A moment written as if it were UTC: "2026-12-21T14:00"
function formatAsUtc(ms: number): string {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** The UTC moment (ms) of a city time */
export function cityTimeToUtc(time: string, timeZone: string): number {
  const asUtc = Date.parse(`${time.slice(0, 16)}:00Z`)
  // The offset at the guess, then at the corrected moment: right also next to a clock change
  const guess = asUtc - getOffsetMinutes(timeZone, new Date(asUtc)) * 60_000
  return asUtc - getOffsetMinutes(timeZone, new Date(guess)) * 60_000
}

/** The city time of a UTC moment (ms), "YYYY-MM-DDTHH:MM" */
export function utcToCityTime(ms: number, timeZone: string): string {
  return formatAsUtc(ms + getOffsetMinutes(timeZone, new Date(ms)) * 60_000)
}
