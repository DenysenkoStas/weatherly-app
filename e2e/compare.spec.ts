import { expect, test } from '@playwright/test'
import { mockApis } from './mocks'

test.beforeEach(async ({ context }) => {
  await mockApis(context)
})

test('compares the city with one found in the search, also after a reload', async ({ page }) => {
  await page.goto('./?lat=49.59&lon=34.55')
  const open = page.getByRole('button', { name: 'Порівняти з іншим містом' })
  await open.click()

  const now = page.getByRole('region', { name: 'Порівняння · Зараз' })
  await expect(now).toBeFocused()
  await expect(now.getByRole('heading', { name: 'Друге місто' })).toBeVisible()

  // In the comparison the search fills the second city; the first one stays
  await page.getByRole('combobox', { name: 'Пошук міста...' }).fill('Київ')
  await page.getByRole('option', { name: /Київ/ }).click()

  await expect(now.getByRole('heading', { name: 'Полтава' })).toBeVisible()
  await expect(now.getByRole('heading', { name: 'Київ' })).toBeVisible()
  await expect(now.getByText('Київ: на 7° тепліше')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Прогноз на 16 днів' })).toBeVisible()
  await expect(page).toHaveURL(/lat=49\.59&lon=34\.55&vs=50\.45,30\.52/)
  await expect(page).toHaveTitle('Полтава / Київ — Weatherly')

  await page.reload()
  await expect(now.getByText('Київ: на 7° тепліше')).toBeVisible()
  await expect(now).not.toBeFocused()

  // Closed: the city's cards are back and the focus returns to the button
  await now.getByRole('button', { name: 'Закрити порівняння' }).click()
  await expect(page.getByRole('region', { name: 'Полтава' })).toBeVisible()
  await expect(open).toBeFocused()
  await expect(page).not.toHaveURL(/vs=/)
})

test('takes the second city from a favorite', async ({ page }) => {
  await page.goto('./?lat=50.45&lon=30.52')
  await page.getByRole('button', { name: 'Додати до обраного' }).click()
  await page.goto('./?lat=49.59&lon=34.55')
  await page.getByRole('button', { name: 'Порівняти з іншим містом' }).click()

  const now = page.getByRole('region', { name: 'Порівняння · Зараз' })
  await now.getByRole('button', { name: 'Київ' }).click()
  await expect(now.getByRole('heading', { name: 'Київ' })).toBeVisible()
  // The pressed button is gone: the focus stays in the comparison
  await expect(now).toBeFocused()

  // Removed: the choice again
  await now.getByRole('button', { name: 'Прибрати Київ з порівняння' }).click()
  await expect(now.getByRole('heading', { name: 'Друге місто' })).toBeVisible()
  await expect(now).toBeFocused()
  await expect(page).not.toHaveURL(/vs=/)
})

test('closes on Escape, after the settings menu', async ({ page }) => {
  await page.goto('./?lat=49.59&lon=34.55&vs=50.45,30.52')
  const now = page.getByRole('region', { name: 'Порівняння · Зараз' })
  await expect(now.getByRole('heading', { name: 'Київ' })).toBeVisible()

  // The first Escape closes the menu only
  const settings = page.getByRole('button', { name: /^Налаштування/ })
  await settings.click()
  await expect(settings).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(settings).toHaveAttribute('aria-expanded', 'false')
  await expect(now).toBeVisible()

  // The focus was on the menu button: it stays there
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Полтава' })).toBeVisible()
  await expect(settings).toBeFocused()
  await expect(page).not.toHaveURL(/vs=/)

  // With nothing focused, the focus goes to ⇄, also while the city's card is still loading
  await page.goto('./?lat=49.59&lon=34.55&vs=50.45,30.52')
  await expect(now.getByRole('heading', { name: 'Київ' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Порівняти з іншим містом' })).toBeFocused()
})
