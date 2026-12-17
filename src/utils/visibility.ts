export type VisibilityLevel = 'poor' | 'moderate' | 'good'

export interface Visibility {
  value: string
  unit: 'm' | 'km'
  level: VisibilityLevel
}

// The model goes up to 75 km, but past this the number says nothing new
const MAX_KM = 20

/** Visibility in meters as it is shown: "700 m", "4.2 km", "14 km", "20+ km" */
export function getVisibility(meters: number): Visibility {
  // Rounded first, so 980 m is "1 km" and the level always matches the number on screen
  const rounded = Math.max(Math.round(meters / 100) * 100, 100)
  if (rounded < 1000) return { value: String(rounded), unit: 'm', level: 'poor' }

  const km = rounded / 1000
  const level = km < 4 ? 'poor' : km < 10 ? 'moderate' : 'good'
  if (km >= MAX_KM) return { value: `${MAX_KM}+`, unit: 'km', level }
  return { value: String(km < 10 ? km : Math.round(km)), unit: 'km', level }
}
