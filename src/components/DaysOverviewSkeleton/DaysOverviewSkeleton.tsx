import styles from './DaysOverviewSkeleton.module.scss'

// The forecast has 16 days; for the few places where the API leaves out the last one, the
// real card is a row shorter on narrow screens
const DAYS = 16

export function DaysOverviewSkeleton() {
  return (
    <div className={styles.card} aria-hidden>
      <div className={styles.title} />
      <div className={styles.list}>
        {Array.from({ length: DAYS }, (_, i) => (
          <div key={i} className={styles.row}>
            <div className={styles.label} />
            <div className={styles.icon} />
            <div className={styles.temp} />
            <div className={styles.bar} />
            <div className={styles.temp} />
          </div>
        ))}
      </div>
    </div>
  )
}
