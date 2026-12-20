import { describe, expect, it } from 'vitest'
import { parseLaunchAction, withoutLaunchAction } from './launchAction'

describe('parseLaunchAction', () => {
  it('reads the shortcut actions', () => {
    expect(parseLaunchAction('?action=locate')).toBe('locate')
    expect(parseLaunchAction('?lat=49.59&lon=34.55&action=search')).toBe('search')
  })

  it('ignores a missing or unknown action', () => {
    expect(parseLaunchAction('')).toBeNull()
    expect(parseLaunchAction('?action=')).toBeNull()
    expect(parseLaunchAction('?action=share')).toBeNull()
    expect(parseLaunchAction('?action=Search')).toBeNull()
  })
})

describe('withoutLaunchAction', () => {
  it('removes only the action', () => {
    expect(withoutLaunchAction('https://example.com/app/?action=search')).toBe(
      'https://example.com/app/',
    )
    expect(withoutLaunchAction('https://example.com/app/?lat=1&action=locate&lon=2')).toBe(
      'https://example.com/app/?lat=1&lon=2',
    )
  })

  it('leaves an address without it as it was', () => {
    expect(withoutLaunchAction('https://example.com/app/?lat=1&lon=2')).toBe(
      'https://example.com/app/?lat=1&lon=2',
    )
  })
})
