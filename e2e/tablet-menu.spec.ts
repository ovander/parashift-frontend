import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, STORE_ID } from './fixtures'

for (const [position, path, link] of [
  ['manager', `/stores/${STORE_ID}/team`, 'Coverage'],
  ['admin', '/admin/stores', 'Audit Logs'],
] as const) {
  test(`on a tablet, the ${position}'s page has the full width and the menu opens on demand`, async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await signInAs(page, { ...MOCK_MANAGER, position } as typeof MOCK_MANAGER)
    await mockApiCalls(page)
    await page.goto(path)
    await expect(page.getByRole('link', { name: link })).toBeHidden()
    expect((await page.locator('main').boundingBox())!.width).toBeGreaterThan(760)

    await page.getByRole('button', { name: 'Open menu' }).click()
    await page.getByRole('link', { name: link }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page).not.toHaveURL(path)
  })
}

test('turning the tablet to landscape with the menu open leaves the page usable', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page)
  await page.goto(`/stores/${STORE_ID}/team`)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()

  await page.setViewportSize({ width: 1024, height: 768 })
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('link', { name: 'Coverage' }).click()
  await expect(page).toHaveURL(/\/coverage$/)
})
