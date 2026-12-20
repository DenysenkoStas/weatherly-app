import gloveAnimated from '@meteocons/svg/fill/glove.svg?url'
import gloveStill from '@meteocons/svg-static/fill/glove.svg?url'
import umbrellaAnimated from '@meteocons/svg/fill/umbrella.svg?url'
import umbrellaStill from '@meteocons/svg-static/fill/umbrella.svg?url'
import snowflakeAnimated from '@meteocons/svg/fill/snowflake.svg?url'
import snowflakeStill from '@meteocons/svg-static/fill/snowflake.svg?url'
import thermometerSunAnimated from '@meteocons/svg/fill/thermometer-sun.svg?url'
import thermometerSunStill from '@meteocons/svg-static/fill/thermometer-sun.svg?url'
import type { IconSources } from '../types'
import type { OutfitExtraKind, OutfitLevel } from './outfit'
import { thermometerIcon, uvIndexIcon, windIcon } from './detailIcons'

export const gloveIcon: IconSources = { animated: gloveAnimated, still: gloveStill }
const umbrellaIcon: IconSources = { animated: umbrellaAnimated, still: umbrellaStill }
const snowflakeIcon: IconSources = { animated: snowflakeAnimated, still: snowflakeStill }
const thermometerSunIcon: IconSources = {
  animated: thermometerSunAnimated,
  still: thermometerSunStill,
}

// Meteocons has no clothes but gloves: gloves for the cold, a thermometer for the rest
const LEVEL_ICONS: Record<OutfitLevel, IconSources> = {
  extreme: gloveIcon,
  severe: gloveIcon,
  freezing: gloveIcon,
  cold: gloveIcon,
  cool: thermometerIcon,
  mild: thermometerIcon,
  warm: thermometerSunIcon,
  hot: thermometerSunIcon,
}

export const getOutfitIcon = (level: OutfitLevel): IconSources => LEVEL_ICONS[level]

/** The glove takes up a third of its icon: drawn larger to read as one */
export const hasSmallOutfitIcon = (level: OutfitLevel): boolean => LEVEL_ICONS[level] === gloveIcon

export const outfitExtraIcons: Record<OutfitExtraKind, IconSources> = {
  umbrella: umbrellaIcon,
  waterproof_shoes: snowflakeIcon,
  hood: windIcon,
  sun_protection: uvIndexIcon,
}
