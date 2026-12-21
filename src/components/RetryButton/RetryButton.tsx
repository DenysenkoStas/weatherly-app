import styles from './RetryButton.module.scss'

interface RetryButtonProps {
  onClick: () => void
  label: string
}

/** Next to an error message: loads the data again */
export function RetryButton({ onClick, label }: RetryButtonProps) {
  return (
    <button type="button" className={styles.retry} onClick={onClick}>
      {label}
    </button>
  )
}
