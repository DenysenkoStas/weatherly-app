import { expect, test } from '@playwright/test'
import type { CDPSession, Page } from '@playwright/test'
import { KYIV, POLTAVA, mockApis } from './mocks'

test.use({
  viewport: { width: 375, height: 812 },
  hasTouch: true,
  isMobile: true,
  // Next to Poltava, but not a favorite: the location is a stop of its own
  geolocation: { latitude: 49.62, longitude: 34.6 },
  permissions: ['geolocation'],
})

const favorites = [KYIV, POLTAVA].map((place) => {
  const latitude = Number(place.lat.toFixed(2))
  const longitude = Number(place.lon.toFixed(2))
  return {
    id: `${latitude.toFixed(2)},${longitude.toFixed(2)}`,
    name: place.name.uk,
    latitude,
    longitude,
  }
})

test.beforeEach(async ({ context, page }) => {
  await mockApis(context)
  await page.addInitScript((list) => {
    if (!localStorage.getItem('weatherly_favorites')) {
      localStorage.setItem('weatherly_favorites', JSON.stringify(list))
    }
  }, favorites)
})

// Playwright's touchscreen only taps: real touch moves go through the DevTools protocol
async function swipe(page: Page, cdp: CDPSession, dx: number, dy = 0) {
  const card = page.locator('section', { has: page.getByRole('heading', { level: 2 }) }).first()
  // The previous swipe may still slide the card in: a touch beside it would miss it
  await expect
    .poll(() => card.evaluate((element) => getComputedStyle(element.parentElement!).transform))
    .toBe('none')
  const box = (await card.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + 150
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }],
    })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name })

test('a swipe on the current weather goes through the location and the favorites', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await expect(heading(page, 'Полтава')).toBeVisible()
  const cdp = await context.newCDPSession(page)
  const chips = page.getByRole('navigation', { name: 'Обрані міста' })

  // Location → Kyiv → Poltava
  await swipe(page, cdp, -200)
  await expect(heading(page, 'Київ')).toBeVisible()
  await expect(page).toHaveURL(/lat=50\.45/)
  await expect(chips.getByRole('button', { name: /^Київ/ })).toHaveAttribute('aria-current', 'true')

  // A tapped chip must not stay lit (a touch screen keeps :hover on it) once a swipe moves on
  await chips.getByRole('button', { name: /^Київ/ }).tap()
  await swipe(page, cdp, -200)
  await expect(page).toHaveURL(/lat=49\.59/)
  await expect(heading(page, 'Полтава')).toBeVisible()
  const chipColor = (name: RegExp) =>
    chips
      .getByRole('listitem')
      .filter({ has: page.getByRole('button', { name }) })
      .evaluate((item) => getComputedStyle(item).borderColor)
  await expect.poll(() => chipColor(/^Київ/)).not.toBe(await chipColor(/^Полтава/))

  // The last favorite: nowhere further
  await swipe(page, cdp, -200)
  await page.waitForTimeout(500)
  await expect(page).toHaveURL(/lat=49\.59/)

  // A vertical move scrolls the page and keeps the city
  await swipe(page, cdp, 20, -300)
  await page.waitForTimeout(500)
  await expect(page).toHaveURL(/lat=49\.59/)

  // Back to the location
  await page.evaluate(() => window.scrollTo(0, 0))
  await swipe(page, cdp, 200)
  await expect(page).toHaveURL(/lat=50\.45/)
  await expect(heading(page, 'Київ')).toBeVisible()
  await swipe(page, cdp, 200)
  await expect(page.getByRole('button', { name: 'Моє місцезнаходження' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
