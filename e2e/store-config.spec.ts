import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, STORE_ID } from './fixtures'

const OPTIONS = {
  employee_positions: [], job_roles: [], leave_types: [], rule_types: [], rule_severities: [],
  shift_statuses: [], assignment_statuses: [], plan_states: [],
  days_of_week: [{ value: 1, label: 'Monday' }, { value: 2, label: 'Tuesday' }],
}

test('the opening hours show when the list of days arrives after them', async ({ page }) => {
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page, {
    '/stores/me': { id: STORE_ID, opening_hours: [{ day_of_week: 1, open_time: '08:30', close_time: '18:00' }] },
    '/coverage-requirements': [],
    '/exceptions': [],
  })
  let sendDays = () => {}
  const held = new Promise<void>((resolve) => { sendDays = resolve })
  await page.route('**/api/v1/options', async (route) => {
    await held
    await route.fulfill({ json: OPTIONS })
  })

  await Promise.all([
    ...['stores/me', 'coverage-requirements', 'exceptions'].map((path) => page.waitForResponse((r) => r.url().includes(path))),
    page.goto(`/stores/${STORE_ID}/config`),
  ])
  await page.waitForTimeout(300) // the page has read them
  sendDays()

  await expect(page.getByRole('checkbox', { name: 'Monday' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Tuesday' })).not.toBeChecked()
  await expect(page.locator('input[type=time]').first()).toHaveValue('08:30')
  await expect(page.getByRole('button', { name: 'Save hours' })).toBeDisabled()
})

test('opening hours that cannot be loaded are not shown as closed, and load on a retry', async ({ page }) => {
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page, { '/options': OPTIONS, '/coverage-requirements': [], '/exceptions': [] })
  let down = true
  await page.route('**/api/v1/stores/me', (route) => down
    ? route.fulfill({ status: 500, json: { error: { key: 'errors.unknown' } } })
    : route.fulfill({ json: { id: STORE_ID, opening_hours: [{ day_of_week: 2, open_time: '08:30', close_time: '18:00' }] } }))

  await page.goto(`/stores/${STORE_ID}/config`)
  const problem = page.getByRole('alert').filter({ hasText: 'The opening hours could not be loaded.' })
  await expect(problem).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0) // nothing to tick, so nothing to save over the real hours
  await expect(page.getByRole('button', { name: 'Save hours' })).toBeDisabled()

  down = false
  await problem.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByRole('checkbox', { name: 'Tuesday' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Monday' })).not.toBeChecked()
  await expect(problem).toHaveCount(0)
})
