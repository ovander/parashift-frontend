import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, MOCK_EMPLOYEES_FULL, MOCK_PLAN_DRAFT, STORE_ID } from './fixtures'

for (const width of [390, 768, 1024, 1280, 1600]) {
  test(`every button of the planning toolbar is on screen at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await signInAs(page, { ...MOCK_MANAGER, locale: 'fr' } as typeof MOCK_MANAGER)
    await mockApiCalls(page, { '/employees': { data: MOCK_EMPLOYEES_FULL }, '/plans': MOCK_PLAN_DRAFT })
    await page.goto(`/stores/${STORE_ID}/schedule`)

    const toolbar = page.getByTestId('planning-toolbar')
    await expect(toolbar.getByRole('button', { name: 'Générer' })).toBeVisible()
    for (const button of await toolbar.getByRole('button').all()) await expect(button).toBeInViewport({ ratio: 1 })
    expect((await toolbar.boundingBox())!.height).toBeLessThan(110) // two rows: the calendar keeps the rest
  })
}

test('on a phone, the display layers are in the side panel', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page, { '/plans': MOCK_PLAN_DRAFT })
  await page.goto(`/stores/${STORE_ID}/schedule`)
  const panel = page.getByRole('button', { name: 'Show panel' })
  await expect(panel.locator('.pi')).not.toHaveCSS('width', '0px') // an unknown icon draws nothing
  await panel.click()
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Violations' })).toBeInViewport({ ratio: 1 })
})
