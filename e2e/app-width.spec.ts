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
