import type { GeoResult } from '../types'

const normalize = (name: string) => name.toLowerCase().replace(/['’ʼ`]/g, '')

/**
 * One list from the search for a Ukrainian name and for its Latin spelling. First the places with
 * exactly this name, larger ones first; the Latin one counts only in Ukraine, as elsewhere it is
 * a coincidence. Then the other matches, the Ukrainian spelling before the Latin.
 */
export function mergeCities(
  query: string,
  latin: string,
  byName: GeoResult[],
  byLatin: GeoResult[],
): GeoResult[] {
  const unique = [...new Map([...byName, ...byLatin].map((city) => [city.id, city])).values()]
  const isExact = ({ name, country_code }: GeoResult) =>
    normalize(name) === normalize(query) || (normalize(name) === latin && country_code === 'UA')

  return [
    ...unique.filter(isExact).sort((a, b) => (b.population ?? 0) - (a.population ?? 0)),
    ...unique.filter((city) => !isExact(city)),
  ]
}
