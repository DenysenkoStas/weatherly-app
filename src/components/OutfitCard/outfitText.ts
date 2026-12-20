import type { Outfit, OutfitExtra, OutfitExtraKind, OutfitLevel, OutfitPart } from '../../utils'
import { formatHourLabel } from '../../utils'
import type { Clock } from '../../utils'

export interface OutfitTextTranslations {
  outfit_levels: Record<OutfitLevel, string>
  outfit_warm_evening: string
  outfit_warm_evening_part: string
  outfit_extras_short: Record<OutfitExtraKind, string>
  outfit_extras: Record<OutfitExtraKind, string>
  wind_unit: string
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const formatHourRange = (start: string, end: string, clock: Clock) =>
  `${formatHourLabel(start, clock)}–${formatHourLabel(end, clock)}`

/** The whole day in a line: "Тепла куртка й шапка, парасолька" */
export function formatOutfitSummary(outfit: Outfit, t: OutfitTextTranslations): string {
  const clothes = [t.outfit_levels[outfit.level]]
  if (outfit.level === 'warm' && outfit.hasEvening) clothes.push(t.outfit_warm_evening)
  const extras = outfit.extras.map(({ kind }) => t.outfit_extras_short[kind])
  return capitalize([...clothes, ...extras].join(', '))
}

/** For a part of the day; a warm evening also asks for a sweater */
export function formatPartAdvice(part: OutfitPart, t: OutfitTextTranslations): string {
  return capitalize(
    part.part === 'evening' && part.level === 'warm'
      ? t.outfit_warm_evening_part
      : t.outfit_levels[part.level],
  )
}

/** "Парасолька — дощ 10:00–15:00" */
export function formatOutfitExtra(
  extra: OutfitExtra,
  t: OutfitTextTranslations,
  clock: Clock,
): string {
  return t.outfit_extras[extra.kind]
    .replace('{time}', formatHourRange(extra.start, extra.end, clock))
    .replace('{n}', String(extra.peak ?? ''))
    .replace('{unit}', t.wind_unit)
}
