import thermometerAnimated from '@meteocons/svg/fill/thermometer.svg?url'
import thermometerStill from '@meteocons/svg-static/fill/thermometer.svg?url'
import humidityAnimated from '@meteocons/svg/fill/humidity.svg?url'
import humidityStill from '@meteocons/svg-static/fill/humidity.svg?url'
import windAnimated from '@meteocons/svg/fill/wind.svg?url'
import windStill from '@meteocons/svg-static/fill/wind.svg?url'
import barometerAnimated from '@meteocons/svg/fill/barometer.svg?url'
import barometerStill from '@meteocons/svg-static/fill/barometer.svg?url'
import uvIndexAnimated from '@meteocons/svg/fill/uv-index.svg?raw'
import uvIndexStill from '@meteocons/svg-static/fill/uv-index.svg?raw'
import mistAnimated from '@meteocons/svg/fill/mist.svg?url'
import mistStill from '@meteocons/svg-static/fill/mist.svg?url'
import raindropAnimated from '@meteocons/svg/fill/raindrop.svg?url'
import raindropStill from '@meteocons/svg-static/fill/raindrop.svg?url'
import sunriseAnimated from '@meteocons/svg/fill/sunrise.svg?raw'
import sunriseStill from '@meteocons/svg-static/fill/sunrise.svg?raw'
import sunsetAnimated from '@meteocons/svg/fill/sunset.svg?raw'
import sunsetStill from '@meteocons/svg-static/fill/sunset.svg?raw'
import type { IconSources } from '../types'
import { withVisibleDetails } from './iconColors'

export const thermometerIcon: IconSources = {
  animated: thermometerAnimated,
  still: thermometerStill,
}
export const humidityIcon: IconSources = { animated: humidityAnimated, still: humidityStill }
export const windIcon: IconSources = { animated: windAnimated, still: windStill }
export const barometerIcon: IconSources = { animated: barometerAnimated, still: barometerStill }
export const visibilityIcon: IconSources = { animated: mistAnimated, still: mistStill }
export const raindropIcon: IconSources = { animated: raindropAnimated, still: raindropStill }
export const uvIndexIcon: IconSources = {
  animated: withVisibleDetails(uvIndexAnimated),
  still: withVisibleDetails(uvIndexStill),
}
export const sunriseIcon: IconSources = {
  animated: withVisibleDetails(sunriseAnimated),
  still: withVisibleDetails(sunriseStill),
}
export const sunsetIcon: IconSources = {
  animated: withVisibleDetails(sunsetAnimated),
  still: withVisibleDetails(sunsetStill),
}
