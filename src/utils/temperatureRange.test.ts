import { describe, expect, it } from 'vitest'
import { getRangeGradient, getRangePosition, getTemperatureColor } from './temperatureRange'

describe('getTemperatureColor', () => {
  it('returns the stops and blends between them', () => {
    expect(getTemperatureColor(0)).toBe('#38bdf8')
    expect(getTemperatureColor(20)).toBe('#facc15')
    expect(getTemperatureColor(5)).toBe('#41cebc')
  })

  it('keeps the end colours beyond the scale', () => {
    expect(getTemperatureColor(-45)).toBe('#818cf8')
    expect(getTemperatureColor(50)).toBe('#f87171')
  })
})

describe('getRangeGradient', () => {
  it('puts the stops inside the range at their place', () => {
    expect(getRangeGradient(-10, 10, 'celsius')).toBe(
      'linear-gradient(to right, #60a5fa 0%, #38bdf8 50%, #4ade80 100%)',
    )
  })

  it('reads Fahrenheit as Celsius', () => {
    expect(getRangeGradient(14, 50, 'fahrenheit')).toBe(getRangeGradient(-10, 10, 'celsius'))
  })

  it('is one colour when the day does not change', () => {
    expect(getRangeGradient(0, 0, 'celsius')).toBe('#38bdf8')
  })
})

describe('getRangePosition', () => {
  const scale = { min: -10, max: 10 }

  it('places the day on the shared scale', () => {
    expect(getRangePosition(-5, 5, scale)).toEqual({ start: 25, width: 50, current: null })
  })

  it('keeps a short bar visible and inside the track', () => {
    expect(getRangePosition(10, 10, scale)).toEqual({ start: 96, width: 4, current: null })
  })

  it('puts the current temperature on the bar', () => {
    expect(getRangePosition(-5, 5, scale, 0).current).toBe(50)
    expect(getRangePosition(-5, 5, scale, 8).current).toBe(100)
  })
})
