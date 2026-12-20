import { aboutFeatures, paleAboutFeatures, smallAboutFeatures } from '../../utils/aboutIcons'
import type { AboutFeature } from '../../utils/aboutIcons'
import { MeteoIcon } from '../MeteoIcon'
import styles from './Footer.module.scss'

export interface AboutFeaturesProps {
  features: Record<AboutFeature, { title: string; text: string }>
}

/**
 * The feature list of the "About" dialog. Loaded only when the dialog is about to open: its
 * icons alone are ~18 KB that the first screen never needs
 */
export default function AboutFeatures({ features }: AboutFeaturesProps) {
  return (
    <ul className={styles.features}>
      {aboutFeatures.map(([feature, icon]) => (
        <li key={feature} className={styles.feature}>
          <MeteoIcon
            className={[
              styles.featureIcon,
              paleAboutFeatures.has(feature) && styles.paleIcon,
              smallAboutFeatures.has(feature) && styles.smallIcon,
            ]
              .filter(Boolean)
              .join(' ')}
            icon={icon}
            alt=""
          />
          <div>
            <h3 className={styles.featureTitle}>{features[feature].title}</h3>
            <p className={styles.featureText}>{features[feature].text}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
