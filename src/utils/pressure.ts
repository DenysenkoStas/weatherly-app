import type { PressureUnit } from '../types'

// 1 hPa = 100 Pa; 1 mmHg = 133.322 Pa
const MMHG_PER_HPA = 100 / 133.322

/** Pressure from the API (hPa) in the chosen unit, rounded */
export function formatPressure(hpa: number, unit: PressureUnit): number {
  return Math.round(unit === 'mmhg' ? hpa * MMHG_PER_HPA : hpa)
}
