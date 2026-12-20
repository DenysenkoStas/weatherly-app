/** What a PWA shortcut (`shortcuts` in the manifest) opens the app for */
export type LaunchAction = 'locate' | 'search'

const PARAM = 'action'
const ACTIONS: readonly LaunchAction[] = ['locate', 'search']

/** Reads `?action=locate` / `?action=search` from a query string */
export function parseLaunchAction(search: string): LaunchAction | null {
  const value = new URLSearchParams(search).get(PARAM)
  return ACTIONS.find((action) => action === value) ?? null
}

/** Returns `href` without the shortcut's `action`: a shared or reloaded link must not repeat it */
export function withoutLaunchAction(href: string): string {
  const url = new URL(href)
  url.searchParams.delete(PARAM)
  return url.toString()
}
