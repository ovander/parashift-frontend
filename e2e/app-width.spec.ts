import type { Page } from '@playwright/test'
import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, STORE_ID } from './fixtures'

test('the app fills a wide screen, at the browser\'s text size, and stays light in dark mode', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page)
  await page.goto(`/stores/${STORE_ID}/team`)
  await expect(page.locator('main h1, main h2').first()).toBeVisible()

  expect(await page.evaluate(() => ({
    width: document.querySelector('#app')!.getBoundingClientRect().width,
    text: getComputedStyle(document.documentElement).fontSize,
    background: getComputedStyle(document.documentElement).backgroundColor,
  }))).toEqual({ width: 1440, text: '16px', background: 'rgba(0, 0, 0, 0)' })
})

// Where the page's text and controls start and end, inside the part right of the menu.
const extent = (page: Page) => page.evaluate(() => {
  const main = document.querySelector('main')!
  const area = main.getBoundingClientRect()
  const boxes = [...main.querySelectorAll('h1, h2, p, button, table, input, .fc')].map((e) => e.getBoundingClientRect()).filter((b) => b.width && b.height)
  return { left: Math.round(Math.min(...boxes.map((b) => b.left)) - area.left), right: Math.round(area.right - Math.max(...boxes.map((b) => b.right))), area: Math.round(area.width) }
})

async function openWide(page: Page, position: string, path: string, width: number) {
  await page.setViewportSize({ width, height: 1080 })
  await signInAs(page, { ...MOCK_MANAGER, position } as typeof MOCK_MANAGER)
  await mockApiCalls(page)
  await page.goto(path)
  await expect(page.locator('main :is(h1, h2, button):visible').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
}

const store = `/stores/${STORE_ID}`
const lists = {
  manager:  ['coverage', 'leave/approve', 'swaps/approve', 'team', 'rules', 'config', 'templates'].map((p) => `${store}/${p}`),
  employee: ['my-week', 'leave'].map((p) => `${store}/${p}`),
  admin:    ['', '/stores', '/managers', '/employees', '/audit-logs', '/contracts'].map((p) => `/admin${p}`),
}

for (const [position, paths] of Object.entries(lists)) for (const path of paths) {
  test(`${path.replace(store, '')} (${position}) stays in the middle of a large screen`, async ({ page }) => {
    await openWide(page, position, path, 1920)
    for (const width of [1920, 2560]) {
      await page.setViewportSize({ width, height: 1080 })
      const { left, right, area } = await extent(page)
      expect(area - left - right, `${width} px`).toBeLessThanOrEqual(1280)
      expect(left, `${width} px`).toBeGreaterThanOrEqual((area - 1280) / 2 - 1)
      expect(right, `${width} px`).toBeGreaterThanOrEqual((area - 1280) / 2 - 1)
    }
  })
}

for (const path of ['planner', 'schedule']) {
  test(`the calendar of /${path} uses the full width of a large screen`, async ({ page }) => {
    await openWide(page, 'manager', `${store}/${path}`, 2560)
    await expect(page.locator('main .fc')).toBeVisible()
    const { left, right } = await extent(page)
    expect(left + right).toBeLessThan(60)
  })
}
