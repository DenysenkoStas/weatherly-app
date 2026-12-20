import type { Language } from '../types'

// Names of places the user picked (search, recent, favorites), by place id ("lat,lon" to 2 decimals).
// They win over the reverse geocoding: in Tokyo, Beijing or London OpenStreetMap's `city` is
// a ward or a borough (Shinjuku, Dongcheng, City of Westminster), not the city that was picked.

const CYRILLIC = /[\u0400-\u04FF]/

/**
 * Is the name written for the interface language? A Latin name in Ukrainian is the search's
 * transliteration ("Kalashnyky") or a name from the other language: the reverse geocoding
 * knows better
 */
export function fitsLanguage(name: string, language: Language): boolean {
  return language === 'uk' ? CYRILLIC.test(name) : !CYRILLIC.test(name)
}

/** The picked name of a place, if it suits the language */
export function getPlaceName(
  names: Record<string, string>,
  id: string | null,
  language: Language,
): string | null {
  const name = id ? names[id] : undefined
  return name && fitsLanguage(name, language) ? name : null
}
