import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, MOCK_EMPLOYEE, STORE_ID } from './fixtures'
import type { Page } from '@playwright/test'

const at = '2026-03-30T08:00:00Z'
const OPTIONS = {
  leave_types:     [{ value: 'vacation', label: 'Vacation' }],
  rule_types:      [{ value: 'MAX_HOURS', label: 'Max Hours' }],
  rule_severities: [{ value: 'WARNING', label: 'Warning' }],
  employee_positions: [], job_roles: [], days_of_week: [], shift_statuses: [], assignment_statuses: [], plan_states: [],
}

const refuse = (page: Page, method: string, url: string) => page.route(url, (route) =>
  route.request().method() === method ? route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }) : route.fallback())

async function pickDates(page: Page) {
  const form = page.getByRole('dialog', { name: 'Request Leave' })
  for (const i of [0, 1]) {
    await form.locator('.p-datepicker input').nth(i).click()
    await page.locator('.p-datepicker-panel').getByText('28', { exact: true }).last().click()
    await expect(page.locator('.p-datepicker-panel')).toHaveCount(0)
  }
}

async function openRules(page: Page) {
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page, {
    '/options': OPTIONS,
    '/rules':   [{ id: 'r0', store_id: STORE_ID, rule_type: 'MAX_HOURS', is_enabled: true, severity: 'WARNING', description: 'A rule', configuration: { max_weekly_hours: 38 }, created_at: at, updated_at: at }],
  })
  await refuse(page, 'PUT', '**/rules/r0')
  await page.goto(`/stores/${STORE_ID}/rules`)
}

test('a rule the server refuses is not shown as saved', async ({ page }) => {
  await openRules(page)
  const edit = page.locator('tbody button:has(.pi-pencil)')
  const form = page.locator('.p-drawer')
  await edit.click()
  await expect(form.getByText('Edit Rule')).toBeVisible()
  await expect(form.getByText('Saved')).toHaveCount(0)
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(form.locator('.bg-red-50')).toBeVisible()
  await expect(form.getByText('Saved')).toHaveCount(0)

  // The error is about that attempt, not the next one.
  await form.getByRole('button', { name: 'Cancel' }).click()
  await expect(form).toHaveCount(0)
  await edit.click()
  await expect(form.getByText('Edit Rule')).toBeVisible()
  await expect(form.locator('.bg-red-50')).toHaveCount(0)
  await expect(form.getByText('Saved')).toHaveCount(0)
})

test('a change that was refused or cancelled is not in the form when the rule is opened again', async ({ page }) => {
  await openRules(page)
  const edit = page.locator('tbody button:has(.pi-pencil)')
  const form = page.locator('.p-drawer')
  await edit.click()
  await form.getByLabel('Description').fill('Changed')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(form.locator('.bg-red-50')).toBeVisible()
  await form.getByRole('button', { name: 'Cancel' }).click()
  await expect(form).toHaveCount(0)
  await edit.click()
  await expect(form.getByLabel('Description')).toHaveValue('A rule')
})

test('a leave request the server refuses is not shown as saved', async ({ page }) => {
  await signInAs(page, MOCK_EMPLOYEE)
  await mockApiCalls(page, { '/options': OPTIONS, '/leave-requests': { data: [] } })
  await refuse(page, 'POST', '**/leave-requests')
  await page.goto(`/stores/${STORE_ID}/leave`)
  const open = page.locator('main button:has(.pi-plus)').first()
  const form = page.getByRole('dialog', { name: 'Request Leave' })
  await open.click()
  await expect(form).toBeVisible()
  await expect(form.getByText('Saved')).toHaveCount(0)
  await pickDates(page)
  await form.getByRole('button', { name: 'Request Leave' }).click()
  await expect(form.locator('.bg-red-50')).toBeVisible()
  await expect(form.getByText('Saved')).toHaveCount(0)

  await form.getByRole('button', { name: 'Cancel' }).click()
  await expect(form).toHaveCount(0)
  await open.click()
  await expect(form).toBeVisible()
  await expect(form.locator('.bg-red-50')).toHaveCount(0)
  await expect(form.getByText('Saved')).toHaveCount(0)
})

test('a leave request on its way cannot be sent twice by reopening the form', async ({ page }) => {
  await signInAs(page, MOCK_EMPLOYEE)
  await mockApiCalls(page, { '/options': OPTIONS, '/leave-requests': { data: [] } })
  await page.route('**/leave-requests', (route) => route.request().method() === 'POST' ? undefined : route.fallback()) // never answers
  await page.goto(`/stores/${STORE_ID}/leave`)
  const open = page.locator('main button:has(.pi-plus)').first()
  const form = page.getByRole('dialog', { name: 'Request Leave' })
  await open.click()
  await pickDates(page)
  await form.getByRole('button', { name: 'Request Leave' }).click()
  await expect(form.getByRole('button', { name: 'Request Leave' })).toBeDisabled()
  await form.getByRole('button', { name: 'Cancel' }).click()
  await expect(form).toHaveCount(0)
  await open.click()
  await expect(form.getByRole('button', { name: 'Request Leave' })).toBeDisabled()
})

test('a leave request refused after the form was closed is said to be refused', async ({ page }) => {
  await signInAs(page, MOCK_EMPLOYEE)
  await mockApiCalls(page, { '/options': OPTIONS, '/leave-requests': { data: [] } })
  let answer = () => {}
  const closed = new Promise<void>((resolve) => { answer = resolve })
  await page.route('**/leave-requests', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    await closed
    await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' })
  })
  await page.goto(`/stores/${STORE_ID}/leave`)
  const open = page.locator('main button:has(.pi-plus)').first()
  const form = page.getByRole('dialog', { name: 'Request Leave' })
  await open.click()
  await pickDates(page)
  await form.getByRole('button', { name: 'Request Leave' }).click()
  await form.getByRole('button', { name: 'Cancel' }).click()
  await expect(form).toHaveCount(0)
  const refused = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/leave-requests'))
  answer()
  await refused
  await open.click()
  await expect(form.locator('.bg-red-50')).toBeVisible()
})

test('a rule that cannot be switched off says so at once, not in the next form', async ({ page }) => {
  await openRules(page)
  await page.locator('tbody [role=switch]').click()
  await expect(page.locator('.p-toast-message-error')).toBeVisible()
  await expect(page.locator('tbody [role=switch]')).toBeChecked()
  await page.locator('tbody button:has(.pi-pencil)').click()
  await expect(page.locator('.p-drawer').getByText('Edit rule')).toBeVisible()
  await expect(page.locator('.p-drawer .bg-red-50')).toHaveCount(0)
})
