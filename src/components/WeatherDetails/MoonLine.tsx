import { getMoonPhase } from '../../utils'
import { getMoonIcon } from '../../utils/wmoIcons'
import { MeteoIcon } from '../MeteoIcon'
import type { WeatherDetailsTranslations } from './WeatherDetails'
import a11y from '../../styles/a11y.module.scss'
import styles from './MoonLine.module.scss'

interface MoonLineProps {
  t: Pick<WeatherDetailsTranslations, 'moon_phases' | 'moon_illuminated' | 'moon_title'>
}

export function MoonLine({ t }: MoonLineProps) {
  // The same for every city: the moment the data is shown
  const moon = getMoonPhase(new Date())

  return (
    <span className={styles.moon} title={t.moon_title}>
      <MeteoIcon className={styles.moonIcon} icon={getMoonIcon(moon.phase)} />
      {/* One block, so a narrow screen wraps the name and keeps "· 89%" with it */}
      <span className={styles.moonText}>
        {t.moon_phases[moon.phase]}
        <span aria-hidden="true">{'\u00a0·\u00a0'}</span>
        <span className={a11y.visuallyHidden}>, {t.moon_illuminated} </span>
        {Math.round(moon.illumination * 100)}%
      </span>
    </span>
  )
}
