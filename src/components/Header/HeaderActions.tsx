import type { Theme, Translations } from '../../types'
import { SettingsMenu } from '../SettingsMenu'
import type { SettingsMenuProps } from '../SettingsMenu'
import { LocationIcon, MoonIcon, SunIcon } from '../ThemeIcons'
import styles from './HeaderActions.module.scss'

interface HeaderActionsProps {
  geolocation: { supported: boolean; denied: boolean; loading: boolean }
  /** The weather on screen is for the user's position */
  isViewingLocation: boolean
  onLocate: () => void
  settings: Omit<SettingsMenuProps, 'buttonClassName' | 'iconClassName' | 't'>
  theme: Theme
  onToggleTheme: () => void
  onToggleLanguage: () => void
  t: Translations
}

/** The buttons of the header: my location, settings, theme, language */
export function HeaderActions({
  geolocation,
  isViewingLocation,
  onLocate,
  settings,
  theme,
  onToggleTheme,
  onToggleLanguage,
  t,
}: HeaderActionsProps) {
  const iconButtonClass = `${styles.button} ${styles.iconButton}`

  return (
    <>
      {geolocation.supported && (
        <button
          type="button"
          className={iconButtonClass}
          onClick={onLocate}
          disabled={geolocation.denied}
          aria-label={t.locate_me}
          aria-pressed={isViewingLocation}
          aria-busy={geolocation.loading}
          title={geolocation.denied ? t.errors.geolocation_denied : t.locate_me}
        >
          <LocationIcon
            className={`${styles.icon}${geolocation.loading ? ` ${styles.locating}` : ''}`}
          />
        </button>
      )}
      <SettingsMenu
        {...settings}
        buttonClassName={iconButtonClass}
        iconClassName={styles.icon}
        t={t}
      />
      <button
        type="button"
        className={iconButtonClass}
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? t.theme_light : t.theme_dark}
        title={theme === 'dark' ? t.theme_light : t.theme_dark}
      >
        {theme === 'dark' ? (
          <SunIcon className={styles.icon} />
        ) : (
          <MoonIcon className={styles.icon} />
        )}
      </button>
      <button
        type="button"
        className={styles.button}
        onClick={onToggleLanguage}
        aria-label={t.language_switch}
        title={t.language_switch}
      >
        {t.language}
      </button>
    </>
  )
}
