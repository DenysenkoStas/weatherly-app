import type { FavoriteCity, Translations } from '../../types'
import shared from './shared.module.scss'
import styles from './City.module.scss'

interface CityPickerProps {
  choices: FavoriteCity[]
  onChoose: (city: FavoriteCity) => void
  t: Translations
}

/** In place of the second city: the favorites and the recent cities to choose from */
export function CityPicker({ choices, onChoose, t }: CityPickerProps) {
  return (
    <div className={`${styles.city} ${shared.b} ${styles.picker}`}>
      <div className={styles.cityHead}>
        <span className={styles.dot} aria-hidden />
        <h3 className={styles.cityName}>{t.compare.pick}</h3>
      </div>
      <div className={styles.choices}>
        {choices.map((city) => (
          <button
            key={city.id}
            type="button"
            className={styles.choice}
            onClick={() => onChoose(city)}
          >
            {city.name}
          </button>
        ))}
      </div>
      <p className={styles.hint}>{t.compare.pick_hint}</p>
    </div>
  )
}
