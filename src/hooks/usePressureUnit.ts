import { useEffect, useState } from 'react'
import type { PressureUnit } from '../types'

const STORAGE_KEY = 'weatherly-pressure'

export function loadPressureUnit(): PressureUnit {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'mmhg' ? 'mmhg' : 'hpa'
  } catch {
    return 'hpa'
  }
}

// Apart from the other units: they change the API request, this one only the numbers on screen
export function usePressureUnit() {
  const [pressureUnit, setPressureUnit] = useState<PressureUnit>(loadPressureUnit)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, pressureUnit)
    } catch {
      // Storage can be full or disabled (private mode) — the choice just isn't remembered
    }
  }, [pressureUnit])

  return { pressureUnit, setPressureUnit }
}
