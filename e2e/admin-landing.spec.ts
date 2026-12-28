import { test, expect, signInAs, mockApiCalls } from './fixtures'

// A platform admin has no store: GET /me answers without store_id. Signing in
// returns to "/", which must not leave them on the public page.
test('a platform admin who returns to "/" lands in the admin area', async ({ page }) => {
  await mockApiCalls(page)
  await signInAs(page, {
    id: 'f6a7b8c9-0000-0000-0000-000000000006', email: 'admin@parashift.test', name: 'Test Admin', position: 'admin',
  })
  await page.goto('/')
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('link', { name: 'Audit Logs' }).first()).toBeVisible()
})
