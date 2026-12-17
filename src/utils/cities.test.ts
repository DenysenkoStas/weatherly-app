import { describe, expect, it } from 'vitest'
import type { GeoResult } from '../types'
import { mergeCities } from './cities'

const city = (id: number, name: string, country_code = 'UA', population?: number): GeoResult => ({
  id,
  name,
  country: '',
  country_code,
  latitude: 0,
  longitude: 0,
  population,
})

const ids = (cities: GeoResult[]) => cities.map(({ id }) => id)

describe('mergeCities', () => {
  it('puts the exact name before similar ones', () => {
    const byName = [city(1, 'Kalashniki', 'RU')]
    const byLatin = [city(2, 'Kalashnyky'), city(3, 'Kalashnyky')]
    expect(ids(mergeCities('Калашники', 'kalashnyky', byName, byLatin))).toEqual([2, 3, 1])
  })

  it('sorts the same names by population and drops duplicates', () => {
    const byName = [city(1, 'Щербані', 'UA', 1944), city(2, 'Щербані'), city(3, 'Щербанівське')]
    const byLatin = [city(4, 'Shcherbani', 'UA', 2100), city(1, 'Щербані', 'UA', 1944)]
    expect(ids(mergeCities('щербані', 'shcherbani', byName, byLatin))).toEqual([4, 1, 2, 3])
  })

  it('keeps Latin matches of other countries last', () => {
    const byName = [city(1, 'Калашне', 'UA')]
    const byLatin = [city(2, 'Kalash', 'PK', 5000)]
    expect(ids(mergeCities('Калаш', 'kalash', byName, byLatin))).toEqual([1, 2])
    expect(ids(mergeCities('Калаш', 'kalash', [], byLatin))).toEqual([2])
  })

  it('ignores the kind of apostrophe', () => {
    const byName = [
      city(1, 'Кам’янець-Подільський', 'UA', 97_908),
      city(2, "Кам'янець", 'UA', 5675),
    ]
    expect(ids(mergeCities('Камʼянець', 'kamianets', byName, []))).toEqual([2, 1])
  })
})
