import { expect, test } from '@playwright/test'
import { mockApis } from './mocks'

test.beforeEach(async ({ context }) => {
  await mockApis(context)
})

test('a day picked in the overview opens its hours in the forecast', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('./?lat=49.59&lon=34.55')

  const overview = page.getByRole('region', { name: 'Прогноз на 16 днів' })
  const days = overview.getByRole('button')
  await expect(days).toHaveCount(16)
  await expect(days.first()).toHaveAttribute('aria-current', 'true')

  // On a phone the forecast card is out of sight once the overview is scrolled to
  await days.nth(9).scrollIntoViewIfNeeded()
  const forecast = page.getByRole('region', { name: 'Прогноз', exact: true })
  await expect(forecast).not.toBeInViewport()

  await days.nth(9).click()
  const tab = page.getByRole('tablist', { name: 'Дні прогнозу' }).getByRole('tab').nth(9)
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  await expect(tab).toBeFocused()
  await expect(days.nth(9)).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('tabpanel')).toBeInViewport()
})
