import { expect, test } from '@playwright/test'
import { mockApis } from './mocks'

const ERROR = 'Не вдалося отримати дані погоди'
// The mocks don't know this place: its weather fails to load
const FAILING = { id: '10.00,10.00', name: 'Невідоме', latitude: 10, longitude: 10 }

test.beforeEach(async ({ context, page }) => {
  await mockApis(context)
  await page.addInitScript((city) => {
    localStorage.setItem('weatherly_favorites', JSON.stringify([city]))
  }, FAILING)
})

test('only the message is left when the weather of a city fails to load', async ({ page }) => {
  await page.goto('./?lat=10&lon=10')
  const main = page.getByRole('main')
  await expect(main.getByRole('alert')).toHaveText(ERROR)
  await expect(main).toHaveText(ERROR)
  await expect(page.getByText('Завантаження погоди…')).toHaveCount(0)
  // Skeletons have no text: the page would be much taller with them
  expect((await main.boundingBox())!.height).toBeLessThan(100)
})

test("the previous city's weather doesn't stay under the name of a failed one", async ({
  page,
}) => {
  await page.goto('./?lat=49.59&lon=34.55')
  await expect(page.getByRole('region', { name: 'Полтава' })).toBeVisible()

  await page.getByRole('button', { name: /^Невідоме/ }).click()
  await expect(page.getByRole('main')).toHaveText(ERROR)
})

test('a failed city loads by itself when the network is back', async ({ page, context }) => {
  await context.route(/^https:\/\/api\.open-meteo\.com\/.*daily=/, (route) => route.abort())
  await page.goto('./?lat=49.59&lon=34.55')
  await expect(page.getByRole('main')).toHaveText(ERROR)

  await context.unroute(/^https:\/\/api\.open-meteo\.com\/.*daily=/)
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(page.getByRole('region', { name: 'Полтава' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('the comparison names the city that failed to load', async ({ page }) => {
  await page.goto('./?lat=10&lon=10&vs=49.59,34.55')
  const now = page.getByRole('region', { name: 'Порівняння · Зараз' })
  await expect(now.getByRole('alert')).toHaveText(ERROR)
  await expect(now.getByText('-2°C')).toBeVisible()
})
