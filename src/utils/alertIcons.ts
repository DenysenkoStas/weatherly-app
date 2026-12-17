import thermometerSnowAnimated from '@meteocons/svg/fill/thermometer-snow.svg?url'
import thermometerSnowStill from '@meteocons/svg-static/fill/thermometer-snow.svg?url'
import thermometerColderAnimated from '@meteocons/svg/fill/thermometer-colder.svg?url'
import thermometerColderStill from '@meteocons/svg-static/fill/thermometer-colder.svg?url'
import thermometerSunAnimated from '@meteocons/svg/fill/thermometer-sun.svg?url'
import thermometerSunStill from '@meteocons/svg-static/fill/thermometer-sun.svg?url'
import type { IconSources } from '../types'
import type { AlertKind } from './alerts'
import { windIcon } from './detailIcons'
import { wmoIcons } from './wmoIcons'

const thermometerSnow: IconSources = {
  animated: thermometerSnowAnimated,
  still: thermometerSnowStill,
}

export const alertIcons: Record<AlertKind, IconSources> = {
  ice: thermometerSnow,
  gusts: windIcon,
  thunderstorm: wmoIcons[95],
  snow: wmoIcons[75],
  rain: wmoIcons[65],
  cold: { animated: thermometerColderAnimated, still: thermometerColderStill },
  heat: { animated: thermometerSunAnimated, still: thermometerSunStill },
  frost: thermometerSnow,
}
