import { useRef } from 'react'
import type { MouseEvent } from 'react'
import { aboutFeatures, paleAboutFeatures } from '../../utils/aboutIcons'
import type { AboutFeature } from '../../utils/aboutIcons'
import { MeteoIcon } from '../MeteoIcon'
import styles from './Footer.module.scss'

const OPEN_METEO_URL = 'https://open-meteo.com/'
const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright'
const METEOCONS_URL = 'https://github.com/basmilius/meteocons'
const GITHUB_URL = 'https://github.com/DenysenkoStas/weatherly-app'

interface FooterTranslations {
  about: {
    title: string
    intro: string
    close: string
    features: Record<AboutFeature, { title: string; text: string }>
    data: string
    weather_data: string
    places: string
    icons: string
    source: string
    new_tab: string
    shortcuts: string
    shortcut_search: string
    shortcut_days: string
  }
}

interface FooterProps {
  t: FooterTranslations
}

interface ExternalLinkProps {
  href: string
  newTab: string
  children: string
}

function ExternalLink({ href, newTab, children }: ExternalLinkProps) {
  return (
    <a className={styles.link} href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className={styles.visuallyHidden}> ({newTab})</span>
    </a>
  )
}

/**
 * A quiet row under the cards: the "About" dialog, the data sources (Open-Meteo asks for
 * attribution under CC BY 4.0, OpenStreetMap under ODbL) and the source code
 */
export function Footer({ t }: FooterProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { about } = t

  const close = () => dialogRef.current?.close()

  // A click on the dimmed backdrop lands on the dialog itself, outside its padding box
  const handleDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) close()
  }

  return (
    <footer className={styles.footer}>
      {/* Two groups that never break inside: a narrow screen puts them on two lines */}
      <span className={styles.group}>
        <button
          type="button"
          className={styles.aboutButton}
          onClick={() => dialogRef.current?.showModal()}
          aria-haspopup="dialog"
        >
          {about.title}
        </button>
        <span className={styles.separator} aria-hidden="true">
          ·
        </span>
        <ExternalLink href={GITHUB_URL} newTab={about.new_tab}>
          GitHub
        </ExternalLink>
      </span>
      <span className={`${styles.separator} ${styles.groupSeparator}`} aria-hidden="true">
        ·
      </span>
      <span className={styles.group}>
        {about.data}:{' '}
        <ExternalLink href={OPEN_METEO_URL} newTab={about.new_tab}>
          Open-Meteo
        </ExternalLink>
        ,{' '}
        <ExternalLink href={OSM_COPYRIGHT_URL} newTab={about.new_tab}>
          © OpenStreetMap
        </ExternalLink>
      </span>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="about-title"
        onClick={handleDialogClick}
      >
        <div className={styles.content}>
          <div className={styles.header}>
            <h2 id="about-title" className={styles.title}>
              {about.title}
            </h2>
            <button
              type="button"
              className={styles.close}
              onClick={close}
              aria-label={about.close}
              title={about.close}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <p className={styles.intro}>{about.intro}</p>

          <ul className={styles.features}>
            {aboutFeatures.map(([feature, icon]) => (
              <li key={feature} className={styles.feature}>
                <MeteoIcon
                  className={`${styles.featureIcon}${paleAboutFeatures.has(feature) ? ` ${styles.paleIcon}` : ''}`}
                  icon={icon}
                  alt=""
                />
                <div>
                  <h3 className={styles.featureTitle}>{about.features[feature].title}</h3>
                  <p className={styles.featureText}>{about.features[feature].text}</p>
                </div>
              </li>
            ))}
          </ul>

          {/* Only where there is a keyboard to press them */}
          <p className={styles.shortcuts}>
            {about.shortcuts}: <kbd className={styles.key}>/</kbd> — {about.shortcut_search},{' '}
            <kbd className={styles.key}>←</kbd> <kbd className={styles.key}>→</kbd> —{' '}
            {about.shortcut_days}
          </p>

          <p className={styles.credits}>
            {about.weather_data}:{' '}
            <ExternalLink href={OPEN_METEO_URL} newTab={about.new_tab}>
              Open-Meteo
            </ExternalLink>{' '}
            (CC BY 4.0). {about.places}:{' '}
            <ExternalLink href={OSM_COPYRIGHT_URL} newTab={about.new_tab}>
              © OpenStreetMap
            </ExternalLink>
            . {about.icons}:{' '}
            <ExternalLink href={METEOCONS_URL} newTab={about.new_tab}>
              Meteocons
            </ExternalLink>
            .{' '}
            <ExternalLink href={GITHUB_URL} newTab={about.new_tab}>
              {about.source}
            </ExternalLink>
          </p>
        </div>
      </dialog>
    </footer>
  )
}
