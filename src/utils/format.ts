interface DayNames {
  today: string
  days: readonly string[]
}

interface FullDayNames {
  today: string
  days_full: readonly string[]
  months: readonly string[]
}

/** "-2°": without the letter, where the unit is shown elsewhere */
export const formatDegrees = (value: number) => `${Math.round(value)}°`

/** "19 December" for "2026-12-19" */
export function formatDayOfMonth(date: string, t: Pick<FullDayNames, 'months'>): string {
  const day = new Date(date)
  return `${day.getUTCDate()} ${t.months[day.getUTCMonth()]}`
}

/** "Sat 19": the weekday repeats over two weeks, the day of the month tells them apart */
export function formatShortDay(date: string, isToday: boolean, t: DayNames): string {
  if (isToday) return t.today
  const day = new Date(date)
  return `${t.days[day.getUTCDay()]} ${day.getUTCDate()}`
}

/** "Saturday 19 December" */
export function formatFullDay(date: string, isToday: boolean, t: FullDayNames): string {
  if (isToday) return t.today
  return `${t.days_full[new Date(date).getUTCDay()]} ${formatDayOfMonth(date, t)}`
}
