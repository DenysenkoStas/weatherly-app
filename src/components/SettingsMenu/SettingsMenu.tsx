import { useEffect, useId, useRef, useState } from 'react'
import type {
  Motion,
  PressureUnit,
  TemperatureUnit,
  TimeFormat,
  Units,
  WindUnit,
} from '../../types'
import { SettingsIcon } from '../ThemeIcons'
import styles from './SettingsMenu.module.scss'

const TEMPERATURE_UNITS: readonly TemperatureUnit[] = ['celsius', 'fahrenheit']
const WIND_UNITS: readonly WindUnit[] = ['ms', 'kmh']
const PRESSURE_UNITS: readonly PressureUnit[] = ['hpa', 'mmhg']
const TIME_FORMATS: readonly TimeFormat[] = ['auto', '12h', '24h']
const MOTION_MODES: readonly Motion[] = ['auto', 'on', 'off']

interface SettingsMenuTranslations {
  settings: string
  temperature: string
  wind: string
  temp_units: Record<TemperatureUnit, string>
  wind_units: Record<WindUnit, string>
  pressure: string
  pressure_units: Record<PressureUnit, string>
  time_format: string
  time_formats: Record<TimeFormat, string>
  motion: string
  motion_modes: Record<Motion, string>
}

interface SettingsMenuProps {
  units: Units
  onTemperatureChange: (unit: TemperatureUnit) => void
  onWindChange: (unit: WindUnit) => void
  pressureUnit: PressureUnit
  onPressureChange: (unit: PressureUnit) => void
  timeFormat: TimeFormat
  onTimeFormatChange: (timeFormat: TimeFormat) => void
  motion: Motion
  onMotionChange: (motion: Motion) => void
  // Same look as the other header icon buttons
  buttonClassName?: string
  iconClassName?: string
  t: SettingsMenuTranslations
}

interface OptionGroupProps<T extends string> {
  name: string
  legend: string
  options: readonly T[]
  value: T
  labels: Record<T, string>
  onChange: (value: T) => void
}

function OptionGroup<T extends string>({
  name,
  legend,
  options,
  value,
  labels,
  onChange,
}: OptionGroupProps<T>) {
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.segmented}>
        {options.map((option) => (
          <label key={option} className={styles.option}>
            <input
              className={styles.input}
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span className={styles.optionLabel}>{labels[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function SettingsMenu({
  units,
  onTemperatureChange,
  onWindChange,
  pressureUnit,
  onPressureChange,
  timeFormat,
  onTimeFormatChange,
  motion,
  onMotionChange,
  buttonClassName,
  iconClassName,
  t,
}: SettingsMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Handled: the comparison behind the menu stays open
      event.preventDefault()
      setIsOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener('mousedown', handlePointerDown)
    // Capture: runs before the page's own Escape (closing the comparison)
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [isOpen])

  const summary = `${t.temp_units[units.temperature]}, ${t.wind_units[units.wind]}, ${t.pressure_units[pressureUnit]}`

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={buttonClassName}
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        aria-label={`${t.settings}: ${summary}`}
        title={t.settings}
      >
        <SettingsIcon className={iconClassName} />
      </button>

      {isOpen && (
        <div id={menuId} className={styles.menu} role="group" aria-label={t.settings}>
          <OptionGroup
            name={`${menuId}-temperature`}
            legend={t.temperature}
            options={TEMPERATURE_UNITS}
            value={units.temperature}
            labels={t.temp_units}
            onChange={onTemperatureChange}
          />
          <OptionGroup
            name={`${menuId}-wind`}
            legend={t.wind}
            options={WIND_UNITS}
            value={units.wind}
            labels={t.wind_units}
            onChange={onWindChange}
          />
          <OptionGroup
            name={`${menuId}-pressure`}
            legend={t.pressure}
            options={PRESSURE_UNITS}
            value={pressureUnit}
            labels={t.pressure_units}
            onChange={onPressureChange}
          />
          <OptionGroup
            name={`${menuId}-time`}
            legend={t.time_format}
            options={TIME_FORMATS}
            value={timeFormat}
            labels={t.time_formats}
            onChange={onTimeFormatChange}
          />
          <OptionGroup
            name={`${menuId}-motion`}
            legend={t.motion}
            options={MOTION_MODES}
            value={motion}
            labels={t.motion_modes}
            onChange={onMotionChange}
          />
        </div>
      )}
    </div>
  )
}
