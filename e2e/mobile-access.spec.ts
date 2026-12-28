import {
  test, expect, signInAs, mockApiCalls,
  MOCK_EMPLOYEE, MOCK_MANAGER, STORE_ID,
} from './fixtures'

// Below the sidebar's breakpoint, an employee had no way to sign out or to change
// language, and no one could pick a day from the keyboard.
for (const [device, viewport] of Object.entries({
  phone:  { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
})) {
  test.describe(`Employee on a ${device}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-03-30T12:00:00')) // a Monday
      await page.setViewportSize(viewport)
      await signInAs(page, MOCK_EMPLOYEE)
      await mockApiCalls(page)
      await page.goto(`/stores/${STORE_ID}/my-week`)
    })

    test('changes language, then signs out', async ({ page }) => {
      const saved = page.waitForRequest((r) => r.method() === 'PATCH' && r.url().endsWith('/api/v1/me/locale'))
      await page.getByRole('button', { name: 'Account' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Français' }).click()
      expect((await saved).postDataJSON()).toEqual({ locale: 'fr' })
      await expect(page.getByRole('link', { name: 'Ma semaine' })).toBeVisible()

      await expect(page.getByRole('dialog').getByRole('button', { name: 'Français' })).toHaveAttribute('aria-current', 'true')

      const signedOut = page.waitForRequest('**/bff/logout')
      await page.getByRole('dialog').getByRole('button', { name: 'Déconnexion' }).click()
      await signedOut
      await expect(page).toHaveURL(/\/login/)
    })

    test('picks a day from the keyboard', async ({ page }) => {
      const monday  = page.locator('[data-day="2026-03-30"]')
      const tuesday = page.locator('[data-day="2026-03-31"]')
      await expect(monday).toHaveAttribute('aria-current', 'true')
      await monday.focus()
      await page.keyboard.press('Tab')
      await expect(tuesday).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(tuesday).toHaveAttribute('aria-current', 'true')
      await expect(monday).not.toHaveAttribute('aria-current')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Space')
      await expect(page.locator('[data-day="2026-04-01"]')).toHaveAttribute('aria-current', 'true')
    })

    test('week arrows say what they do', async ({ page }) => {
      await page.getByRole('button', { name: 'Next week' }).click()
      await expect(page.locator('[data-day="2026-04-06"]')).toBeVisible()
      await page.getByRole('button', { name: 'Previous week' }).click()
      await expect(page.locator('[data-day="2026-03-30"]')).toBeVisible()
    })
  })
}

test('a manager on a phone changes language from the menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page)
  await page.goto(`/stores/${STORE_ID}/coverage`)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('button', { name: 'Français' }).click()
  await expect(page.getByRole('link', { name: 'Couverture' })).toBeVisible()
})
