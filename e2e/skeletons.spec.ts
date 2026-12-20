import { expect, test, type Page } from '@playwright/test'
import { mockApis } from './mocks'

// The skeletons stand in for the cards while the data loads: the forecast, the details
// and the air quality card must not change size or move their tiles when it arrives.
// The weather card itself is not compared: the real one has extra lines (yesterday,
// the normal, alerts) that come and go with the data.

// Touch below 768px, a mouse from there on (thin scrollbars take room only with a mouse)
const WIDTHS = [320, 375, 700, 1080, 1280]

// Text metrics differ between systems' fonts by a fraction of a pixel
const TOLERANCE = 1

// Known: at 320px the daylight line ("Світловий день 9 год 0 хв") can wrap onto a second
// line, which the skeleton can't know; the sun block and the card's height aren't compared there
const SUN_MAY_WRAP = [320]

// Known: below $desktop the outfit line of the day summary ("Тепла куртка, шапка й рукавички ·
// детальніше ↓") often takes two lines, the skeleton keeps one; there it isn't compared
const OUTFIT_MAY_WRAP = [320, 375, 700]

// Known: at 320px the advice for a part of the day ("Тепла куртка, шапка й рукавички") wraps
// with wider fonts, such as DejaVu Sans on the CI runner
const ADVICE_MAY_WRAP = [320]

// Known: at 320px the day summary's wind ("3 м/с, пориви 8") wraps with wider fonts, such as
// DejaVu Sans on the CI runner; there the forecast is compared without the summary
const SUMMARY_MAY_WRAP = [320]

function expectClose(actual: number, expected: number, what: string) {
  expect(Math.abs(actual - expected), `${what}: ${actual} vs ${expected}`).toBeLessThanOrEqual(
    TOLERANCE,
  )
}

interface Box {
  top: number
  left: number
  width: number
  height: number
}

interface Layout {
  forecast: Box
  // The day summary under the hourly heading
  summary: Box
  // Its last line: what to wear
  outfitLine: Box
  // Taken by the scrollbars of the forecast's rows; 0 where they float over the content
  scrollbars: number
  outfit: Box
  days: Box
  details: Box
  tiles: Box[]
  sun: Box
  air: Box
}

// The cards are the only children of the layout's slots, skeleton or real
async function measure(page: Page): Promise<Layout> {
  return page.evaluate(() => {
    const slots = document.querySelectorAll('main > div')
    const card = (slot: number) => slots[slot].lastElementChild!
    const box = (element: Element, origin?: Element) => {
      const rect = element.getBoundingClientRect()
      const from = origin?.getBoundingClientRect() ?? { top: 0, left: 0 }
      return {
        top: Math.round(rect.top - from.top),
        left: Math.round(rect.left - from.left),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      }
    }

    const forecast = card(1)
    const scrollbars = [...forecast.querySelectorAll('*')]
      .filter((element) => getComputedStyle(element).overflowX === 'auto')
      .reduce(
        (sum, element) =>
          sum + (element as HTMLElement).offsetHeight - (element as HTMLElement).clientHeight,
        0,
      )

    // The details: a grid of six tiles, then the sun block
    const details = card(2)
    const [grid, sun] = details.children

    return {
      forecast: box(forecast),
      summary: box(forecast.querySelector('[class*="_summary_"]')!),
      outfitLine: box(forecast.querySelector('[class*="_summary_"] > :last-child')!),
      scrollbars,
      outfit: box(card(4)),
      days: box(card(3)),
      details: box(details),
      tiles: [...grid.children].map((tile) => box(tile, details)),
      sun: box(sun, details),
      air: box(card(5)),
    }
  })
}

for (const width of WIDTHS) {
  test(`the skeletons match the cards at ${width}px`, async ({ browser }) => {
    const touch = width < 768
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      hasTouch: touch,
      isMobile: touch,
    })
    await mockApis(context)

    // Hold every answer until the skeletons are measured
    let release!: () => void
    const gate = new Promise<void>((resolve) => (release = resolve))
    await context.route(/open-meteo\.com|nominatim\.openstreetmap\.org/, async (route) => {
      await gate
      await route.fallback()
    })

    const page = await context.newPage()
    // Before noon all three parts of the day are ahead, as the outfit skeleton has them;
    // the mocks are in UTC
    const morning = new Date()
    morning.setUTCHours(10, 0, 0, 0)
    await page.clock.setFixedTime(morning)
    await page.goto('./?lat=49.59&lon=34.55')
    await expect(page.locator('main > div')).toHaveCount(6)
    const skeleton = await measure(page)

    release()
    await expect(page.getByRole('heading', { name: 'Полтава' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Якість повітря' })).toBeVisible()
    await page.waitForLoadState('networkidle')
    const real = await measure(page)

    // The skeleton always keeps room for two thin scrollbars where a mouse is used
    const reserved = touch ? 0 : 20 - real.scrollbars
    if (OUTFIT_MAY_WRAP.includes(width)) {
      skeleton.forecast.height -= skeleton.outfitLine.height
      skeleton.summary.height -= skeleton.outfitLine.height
      real.forecast.height -= real.outfitLine.height
      real.summary.height -= real.outfitLine.height
    }
    if (SUMMARY_MAY_WRAP.includes(width)) {
      expectClose(
        skeleton.forecast.height - skeleton.summary.height,
        real.forecast.height + reserved - real.summary.height,
        'forecast without the summary',
      )
    } else {
      expectClose(skeleton.forecast.height, real.forecast.height + reserved, 'forecast')
    }

    if (!ADVICE_MAY_WRAP.includes(width)) {
      expectClose(skeleton.outfit.height, real.outfit.height, 'what to wear')
    }
    expectClose(skeleton.days.height, real.days.height, 'days overview')

    skeleton.tiles.forEach((tile, i) => {
      expectClose(tile.top, real.tiles[i].top, `tile ${i + 1} top`)
      expectClose(tile.height, real.tiles[i].height, `tile ${i + 1} height`)
      // Desktop columns are as wide as their text; on touch screens they share the row equally
      if (touch) {
        expectClose(tile.left, real.tiles[i].left, `tile ${i + 1} left`)
        expectClose(tile.width, real.tiles[i].width, `tile ${i + 1} width`)
      }
    })
    if (!SUN_MAY_WRAP.includes(width)) {
      expectClose(skeleton.sun.top, real.sun.top, 'sun top')
      expectClose(skeleton.sun.height, real.sun.height, 'sun height')
      expectClose(skeleton.details.height, real.details.height, 'details')
    }

    // Its top follows the weather card, which is not compared
    expectClose(skeleton.air.height, real.air.height, 'air quality')

    await context.close()
  })
}
