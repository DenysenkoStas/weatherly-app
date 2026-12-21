import { useMemo } from 'react'
import type { Language } from '../types'
import { useMotion } from './useMotion'
import { usePressureUnit } from './usePressureUnit'
import { getClock, useTimeFormat } from './useTimeFormat'
import { useUnits } from './useUnits'

/** Everything in the settings menu; `menu` goes to it as it is */
export function useSettings(language: Language) {
  const { units, setTemperatureUnit, setWindUnit } = useUnits()
  const { motion, setMotion } = useMotion()
  const { timeFormat, setTimeFormat } = useTimeFormat()
  const { pressureUnit, setPressureUnit } = usePressureUnit()
  const clock = useMemo(() => getClock(timeFormat, language), [timeFormat, language])

  return {
    units,
    motion,
    pressureUnit,
    clock,
    menu: {
      units,
      onTemperatureChange: setTemperatureUnit,
      onWindChange: setWindUnit,
      pressureUnit,
      onPressureChange: setPressureUnit,
      timeFormat,
      onTimeFormatChange: setTimeFormat,
      motion,
      onMotionChange: setMotion,
    },
  }
}
