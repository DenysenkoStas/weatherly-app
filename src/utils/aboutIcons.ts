import compassAnimated from '@meteocons/svg/fill/compass.svg?url'
import compassStill from '@meteocons/svg-static/fill/compass.svg?url'
import fallingStarsAnimated from '@meteocons/svg/fill/falling-stars.svg?url'
import fallingStarsStill from '@meteocons/svg-static/fill/falling-stars.svg?url'
import cloudDownAnimated from '@meteocons/svg/fill/cloud-down.svg?url'
import cloudDownStill from '@meteocons/svg-static/fill/cloud-down.svg?url'
import type { IconSources } from '../types'
import { barometerIcon, humidityIcon, thermometerIcon, windIcon } from './detailIcons'
import { getWeatherIcon } from './wmoIcons'

export type AboutFeature =
  | 'search'
  | 'now'
  | 'forecast'
  | 'hourly'
  | 'details'
  | 'air'
  | 'favorites'
  | 'settings'
  | 'offline'

/** The order of the features in the "About" dialog, each with its icon */
export const aboutFeatures: readonly (readonly [AboutFeature, IconSources])[] = [
  ['search', { animated: compassAnimated, still: compassStill }],
  ['now', thermometerIcon],
  ['forecast', getWeatherIcon(2)],
  ['hourly', getWeatherIcon(0)],
  ['details', humidityIcon],
  ['air', windIcon],
  ['favorites', { animated: fallingStarsAnimated, still: fallingStarsStill }],
  ['settings', barometerIcon],
  ['offline', { animated: cloudDownAnimated, still: cloudDownStill }],
]

/** Pale icons that need darkening on the light theme (like the wind in the details) */
export const paleAboutFeatures: ReadonlySet<AboutFeature> = new Set(['air', 'offline'])
