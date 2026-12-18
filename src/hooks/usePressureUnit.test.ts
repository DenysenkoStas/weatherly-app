import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { loadPressureUnit, usePressureUnit } from './usePressureUnit'

describe('usePressureUnit', () => {
  it('defaults to hPa and ignores unknown values', () => {
    expect(loadPressureUnit()).toBe('hpa')

    localStorage.setItem('weatherly-pressure', 'inHg')
    expect(loadPressureUnit()).toBe('hpa')
  })

  it('remembers the choice', () => {
    const { result } = renderHook(() => usePressureUnit())

    act(() => result.current.setPressureUnit('mmhg'))

    expect(localStorage.getItem('weatherly-pressure')).toBe('mmhg')
    expect(renderHook(() => usePressureUnit()).result.current.pressureUnit).toBe('mmhg')
  })
})
