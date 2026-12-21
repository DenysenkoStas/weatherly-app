import { useId } from 'react'
import a11y from '../../styles/a11y.module.scss'
import styles from './SegmentedControl.module.scss'

interface SegmentedControlProps<T extends string> {
  legend: string
  options: readonly T[]
  value: T
  labels: Record<T, string>
  onChange: (value: T) => void
  /** Small, next to a card's heading: the legend is only for screen readers */
  compact?: boolean
  /** Can set --segment-columns, --segment-padding and --segment-font-size */
  className?: string
}

/** One choice of a few, built on real radio buttons */
export function SegmentedControl<T extends string>({
  legend,
  options,
  value,
  labels,
  onChange,
  compact = false,
  className = '',
}: SegmentedControlProps<T>) {
  const name = useId()

  return (
    <fieldset className={`${styles.group} ${compact ? styles.compact : ''} ${className}`}>
      <legend className={compact ? a11y.visuallyHidden : styles.legend}>{legend}</legend>
      <div className={styles.options}>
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
            <span className={styles.label}>{labels[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
