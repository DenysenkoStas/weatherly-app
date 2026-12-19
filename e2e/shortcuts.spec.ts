import { expect, test } from '@playwright/test'
import { mockApis } from './mocks'

test.beforeEach(async ({ context }) => {
  await mockApis(context)
})

test('"/" opens the search and the arrows switch days', async ({ page }) => {
  await page.goto('./?lat=49.59&lon=34.55')
  await expect(page.getByRole('heading', { name: 'Полтава' })).toBeVisible()

  // A click on an empty part of the page leaves nothing focused
  await page.locator('body').click({ position: { x: 5, y: 300 } })
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  const tabs = page.getByRole('tablist', { name: 'Дні прогнозу' }).getByRole('tab')
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('ArrowLeft')
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('/')
  const search = page.getByRole('combobox')
  await expect(search).toBeFocused()
  // The key itself isn't typed into the field
  await expect(search).toHaveValue('')
})
