import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { KYIV, POLTAVA, mockApis } from './mocks'

test.use({
  geolocation: { latitude: POLTAVA.lat, longitude: POLTAVA.lon },
  permissions: ['geolocation'],
})

test.beforeEach(async ({ context }) => {
  await mockApis(context)
})

interface Shortcut {
  short_name: string
  url: string
  icons: { src: string }[]
}

// The address of a shortcut as the installed app opens it: relative to the manifest
async function shortcutUrl(page: Page, shortName: string): Promise<string> {
  const manifestUrl = new URL('manifest.webmanifest', page.url()).href
  const { shortcuts } = (await (await page.request.get(manifestUrl)).json()) as {
    shortcuts: Shortcut[]
  }
  const shortcut = shortcuts.find((item) => item.short_name === shortName)
  if (!shortcut) throw new Error(`No "${shortName}" shortcut in the manifest`)
  for (const icon of shortcut.icons) {
    const response = await page.request.get(new URL(icon.src, manifestUrl).href)
    expect(response.headers()['content-type']).toBe('image/png')
  }
  return new URL(shortcut.url, manifestUrl).href
}

test('"Search" opens with the search field focused', async ({ page }) => {
  await page.goto('./?lat=49.59&lon=34.55')
  await page.goto(await shortcutUrl(page, 'Search'))

  await expect(page.getByRole('combobox')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Полтава' })).toBeVisible()
  // The address stays a plain city link: a reload or a shared link must not repeat the action
  await expect(page).toHaveURL(/\?lat=49\.59&lon=34\.55$/)
})

test('"My location" goes from the last city to the current position', async ({ page }) => {
  // Kyiv was viewed last, and the device is in Poltava
  await page.goto(`./?lat=${KYIV.lat}&lon=${KYIV.lon}`)
  await expect(page.getByRole('heading', { name: 'Київ' })).toBeVisible()

  await page.goto(await shortcutUrl(page, 'Location'))
  await expect(page.getByRole('heading', { name: 'Полтава' })).toBeVisible()
  await expect(page).toHaveURL(/\?lat=49\.59&lon=34\.55$/)

  // A reload opens Poltava as the last viewed city, without the shortcut
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Полтава' })).toBeVisible()
  await expect(page.getByRole('combobox')).not.toBeFocused()
})
