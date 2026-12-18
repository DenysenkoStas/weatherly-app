import type { WeatherDetailsTranslations } from '../WeatherDetails'
import styles from './WeatherDetailsSkeleton.module.scss'

type TileLabel = 'feels_like' | 'humidity' | 'wind' | 'pressure' | 'uv_index' | 'visibility'

type WeatherDetailsSkeletonTranslations = Pick<WeatherDetailsTranslations, TileLabel>

interface WeatherDetailsSkeletonProps {
  t: WeatherDetailsSkeletonTranslations
}

// Usual widths of the values and of the hints under them, in pixels
const TILES: readonly { label: TileLabel; value: number; hint?: number }[] = [
  { label: 'feels_like', value: 40 },
  { label: 'humidity', value: 36 },
  { label: 'wind', value: 64, hint: 68 },
  { label: 'pressure', value: 40, hint: 32 },
  { label: 'uv_index', value: 16, hint: 48 },
  { label: 'visibility', value: 46, hint: 36 },
]

export function WeatherDetailsSkeleton({ t }: WeatherDetailsSkeletonProps) {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={styles.details}>
        {TILES.map(({ label, value, hint }) => (
          <div key={label} className={styles.detail}>
            <div className={styles.detailIcon} />
            {/* The real label, invisible: the bone is as wide and wraps the same in any language */}
            <div className={styles.label}>
              <span className={styles.labelBone}>{t[label]}</span>
            </div>
            <div className={styles.value} style={{ width: value }} />
            {hint && <div className={styles.hint} style={{ width: hint }} />}
          </div>
        ))}
      </div>

      <div className={styles.sun}>
        <div className={styles.sunBone} />
      </div>
    </div>
  )
}
