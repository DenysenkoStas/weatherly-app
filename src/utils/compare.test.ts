import { describe, expect, it } from 'vitest'
import { parseCompareParam, withCompareParam } from './compare'

describe('parseCompareParam', () => {
  it('reads the second city from vs', () => {
    expect(parseCompareParam('?lat=49.59&lon=34.55&vs=50.45,30.52')).toEqual({
      lat: 50.45,
      lon: 30.52,
    })
  })

  it('ignores a missing, empty or broken value', () => {
    expect(parseCompareParam('?lat=49.59&lon=34.55')).toBeNull()
    expect(parseCompareParam('?vs=')).toBeNull()
    expect(parseCompareParam('?vs=50.45')).toBeNull()
    expect(parseCompareParam('?vs=95,30')).toBeNull()
    expect(parseCompareParam('?vs=abc,def')).toBeNull()
  })
})

describe('withCompareParam', () => {
  const href = 'https://example.com/app/?lat=49.59&lon=34.55'

  it('adds the second city with a readable comma, rounded like lat/lon', () => {
    expect(withCompareParam(href, { lat: 50.45466, lon: 30.5238 })).toBe(
      'https://example.com/app/?lat=49.59&lon=34.55&vs=50.45,30.52',
    )
  })

  it('removes it', () => {
    expect(withCompareParam(`${href}&vs=50.45,30.52`, null)).toBe(href)
  })
})
