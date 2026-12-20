import styles from './OutfitCardSkeleton.module.scss'

// Morning, afternoon and evening: the most the card shows, and all of them before 12:00
const PARTS = 3

export function OutfitCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden>
      <div className={styles.title} />
      <div className={styles.parts}>
        {Array.from({ length: PARTS }, (_, i) => (
          <div key={i} className={styles.part}>
            <div className={styles.icon} />
            <div className={styles.head} />
            <div className={styles.advice} />
          </div>
        ))}
      </div>
    </div>
  )
}
