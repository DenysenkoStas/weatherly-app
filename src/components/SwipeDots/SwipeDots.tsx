import type { SwipeStop } from '../../utils/swipeStops'
import { LocationIcon } from '../ThemeIcons'
import styles from './SwipeDots.module.scss'

interface SwipeDotsProps {
  stops: SwipeStop[]
  /** -1: the city on screen is none of them */
  index: number
}

/**
 * Where the swipe is among the location and the favorites. Only a hint for the gesture:
 * screen readers and the keyboard have the favorites list, so it is hidden from them.
 */
export function SwipeDots({ stops, index }: SwipeDotsProps) {
  if (stops.length < 2) return null
  return (
    <div className={styles.dots} aria-hidden="true">
      {stops.map((stop, i) => {
        const className = `${styles.dot}${i === index ? ` ${styles.active}` : ''}`
        return stop.kind === 'location' ? (
          <LocationIcon key={stop.id} className={`${className} ${styles.location}`} />
        ) : (
          <span key={stop.id} className={className} />
        )
      })}
    </div>
  )
}
