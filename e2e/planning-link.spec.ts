import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, MOCK_PLAN_DRAFT, STORE_ID } from './fixtures'

for (const width of [1280, 390]) {
  test(`a manager reaches "Publish Week" from the menu at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await signInAs(page, MOCK_MANAGER)
    await mockApiCalls(page, { '/plans': MOCK_PLAN_DRAFT })
    await page.goto(`/stores/${STORE_ID}/team`)
    if (width < 768) await page.getByRole('button', { name: 'Open menu' }).click()
    await page.getByRole('link', { name: 'Publishing' }).click()
    await expect(page).toHaveURL(`/stores/${STORE_ID}/schedule`)
    await expect(page.getByRole('button', { name: 'Publish Week' })).toBeInViewport()
  })
}
