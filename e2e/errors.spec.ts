import { expect, test } from '@playwright/test'
import { mockApis } from './mocks'

const ERROR = 'Не вдалося отримати дані погоди'
const RETRY = 'Спробувати ще раз'
// The message and its button, no cards
const ONLY_ERROR = `${ERROR}${RETRY}`
const FORECAST = /^https:\/\/api\.open-meteo\.com\/.*daily=/
const NOMINATIM = /^https:\/\/nominatim\./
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
  await expect(main).toHaveText(ONLY_ERROR)
  await expect(page.getByText('Завантаження погоди…')).toHaveCount(0)
  // Skeletons have no text: the page would be much taller with them
  expect((await main.boundingBox())!.height).toBeLessThan(140)
})

test("the previous city's weather doesn't stay under the name of a failed one", async ({
  page,
}) => {
  await page.goto('./?lat=49.59&lon=34.55')
  await expect(page.getByRole('region', { name: 'Полтава' })).toBeVisible()

  await page.getByRole('button', { name: /^Невідоме/ }).click()
  await expect(page.getByRole('main')).toHaveText(ONLY_ERROR)
})

test('a failed city loads by itself when the network is back', async ({ page, context }) => {
  await context.route(FORECAST, (route) => route.abort())
  await page.goto('./?lat=49.59&lon=34.55')
  await expect(page.getByRole('main')).toHaveText(ONLY_ERROR)

  await context.unroute(FORECAST)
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

test('the button by the error loads the weather again', async ({ page, context }) => {
  await context.route(FORECAST, (route) => route.abort())
  await page.goto('./?lat=49.59&lon=34.55')
  const retry = page.getByRole('button', { name: RETRY })
  await retry.focus()

  // Still no luck: the message comes back, and the button is the next stop of Tab
  const failed = page.waitForEvent('requestfailed', (request) => FORECAST.test(request.url()))
  await page.keyboard.press('Enter')
  await failed
  await expect(page.getByRole('main')).toHaveText(ONLY_ERROR)
  await page.keyboard.press('Tab')
  await expect(retry).toBeFocused()

  await context.unroute(FORECAST)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('region', { name: 'Полтава' })).toBeVisible()
  await expect(retry).toHaveCount(0)
})

test('the comparison loads the failed city again', async ({ page, context }) => {
  // Only the second city fails
  await context.route(FORECAST, (route) =>
    route.request().url().includes('latitude=50.45') ? route.abort() : route.fallback(),
  )
  await page.goto('./?lat=49.59&lon=34.55&vs=50.45,30.52')
  const now = page.getByRole('region', { name: 'Порівняння · Зараз' })
  await expect(now.getByText('-2°C')).toBeVisible()
  await expect(now.getByRole('alert')).toHaveText(ERROR)

  await context.unroute(FORECAST)
  await now.getByRole('button', { name: RETRY }).click()
  await expect(now.getByText('5°C', { exact: true })).toBeVisible()
  await expect(now.getByRole('alert')).toHaveCount(0)
})

test('a place without a name shows its weather under the coordinates', async ({
  page,
  context,
}) => {
  await context.route(NOMINATIM, (route) => route.abort())
  await page.goto('./?lat=49.59&lon=34.55')
  await expect(page.getByRole('region', { name: '49.59, 34.55' })).toBeVisible()
  await expect(page.getByText('-2°C', { exact: true }).first()).toBeVisible()
  await expect(page).toHaveTitle('49.59, 34.55 — Weatherly')

  // The name is asked for again together with the weather
  await context.unroute(NOMINATIM)
  await page.getByRole('button', { name: 'Оновити' }).click()
  await expect(page.getByRole('region', { name: 'Полтава' })).toBeVisible()
})
