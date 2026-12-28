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

test('the calendar\'s own arrows and "today" move the week to publish too', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date('2026-03-30T12:00:00')) // a Monday
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page, { '/employees': { data: MOCK_EMPLOYEES_FULL }, '/plans': MOCK_PLAN_DRAFT })
  await page.goto(`/stores/${STORE_ID}/schedule`)
  const toolbar = page.getByTestId('planning-toolbar')
  const title = page.locator('.fc-toolbar-title')
  await expect(toolbar.getByText('30 Mar 2026')).toBeVisible()

  await page.locator('.fc-resourceTimeGridWeek-button').click()
  await page.locator('.fc-next-button').click()
  await expect(toolbar.getByText('6 Apr 2026')).toBeVisible()
  await expect(page.getByText('Week of 2026-04-06')).toBeVisible()

  await page.locator('.fc-today-button').click()
  await expect(toolbar.getByText('30 Mar 2026')).toBeVisible()
  await expect(title).toContainText('W14')

  // and the toolbar's arrows still move the calendar, also to a week already loaded
  await page.getByRole('button', { name: 'Next week' }).first().click()
  await expect(title).toContainText('W15')
})

for (const path of ['schedule', 'planner']) {
  test(`in day view, the ${path} page stays on the day chosen in another week`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-04-01T12:00:00')) // a Wednesday
    await signInAs(page, MOCK_MANAGER)
    await mockApiCalls(page, { '/employees': { data: MOCK_EMPLOYEES_FULL }, '/plans': MOCK_PLAN_DRAFT })
    await page.goto(`/stores/${STORE_ID}/${path}`)
    const title = page.locator('.fc-toolbar-title')
    const week = (monday: string) => page.waitForResponse((r) => r.url().includes(monday))
    await expect(title).toContainText('Mon, 30 Mar')

    let loaded = week('2026-03-23')
    await page.locator('.fc-prev-button').click()
    await loaded
    await expect(page.locator('.fc-day-sun').first()).toBeVisible()
    await expect(title).toContainText('Sun, 29 Mar')

    loaded = week('2026-03-30')
    await page.locator('.fc-today-button').click()
    await loaded
    await expect(page.locator('.fc-day-wed').first()).toBeVisible()
    await expect(title).toContainText('Wed, 1 Apr')
  })
}
