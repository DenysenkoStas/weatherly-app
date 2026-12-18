import styles from './WeatherCardSkeleton.module.scss'

export function WeatherCardSkeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.favorite} />
      <div className={styles.share} />
      <div className={styles.refresh} />
      <div className={styles.top}>
        <div className={styles.city} />
        <div className={styles.description} />
      </div>

      <div className={styles.icon} />
      <div className={styles.tempBlock}>
        <div className={styles.temp} />
        <div className={styles.comparison}>
          <div className={styles.comparisonSummary} />
          <div className={styles.comparisonDetail} />
        </div>
      </div>

      <div className={styles.updatedAt} />
    </div>
  )
}
