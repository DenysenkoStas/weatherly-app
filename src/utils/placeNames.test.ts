import { describe, expect, it } from 'vitest'
import { fitsLanguage, getPlaceName } from './placeNames'

describe('fitsLanguage', () => {
  it('wants Cyrillic in Ukrainian and none in English', () => {
    expect(fitsLanguage('Токіо', 'uk')).toBe(true)
    expect(fitsLanguage('Kalashnyky', 'uk')).toBe(false)
    expect(fitsLanguage('Tokyo', 'en')).toBe(true)
    expect(fitsLanguage('Токіо', 'en')).toBe(false)
    expect(fitsLanguage('Kraków', 'en')).toBe(true)
  })
})

describe('getPlaceName', () => {
  const names = { '35.69,139.69': 'Токіо', '49.62,34.48': 'Kalashnyky' }

  it('gives the picked name of the place', () => {
    expect(getPlaceName(names, '35.69,139.69', 'uk')).toBe('Токіо')
  })

  it('leaves unknown places and names in another script to the reverse geocoding', () => {
    expect(getPlaceName(names, '51.51,-0.13', 'uk')).toBeNull()
    expect(getPlaceName(names, null, 'uk')).toBeNull()
    expect(getPlaceName(names, '49.62,34.48', 'uk')).toBeNull()
    expect(getPlaceName(names, '35.69,139.69', 'en')).toBeNull()
  })
})
