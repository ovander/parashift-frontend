import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, MOCK_EMPLOYEES_FULL, STORE_ID } from './fixtures'
import type { Page } from '@playwright/test'

// Where the pharmacies are. In UTC, where CI runs, local midnight is right by luck.
test.use({ timezoneId: 'Europe/Brussels' })

const OPTIONS = {
  employee_positions: [{ value: 'employee', label: 'Employee' }], job_roles: [{ value: 'pharmacist', label: 'Pharmacist' }],
  leave_types: [], rule_types: [], rule_severities: [], days_of_week: [], shift_statuses: [], assignment_statuses: [], plan_states: [],
}

async function open(page: Page, position: string, path: string) {
  await signInAs(page, { ...MOCK_MANAGER, position } as typeof MOCK_MANAGER)
  await mockApiCalls(page, {
    '/options':        OPTIONS,
    '/admin/stores':   { data: [{ id: STORE_ID, name: 'Pharmacie Exemple' }], total: 1 },
    '/admin/managers': { data: [] },
    '/employees':      { data: MOCK_EMPLOYEES_FULL, total: 2 },
  })
  await page.goto(path)
}

async function pick(page: Page, date: string) {
  const field = page.getByRole('dialog').getByPlaceholder('YYYY-MM-DD')
  await field.fill(date)
  await field.press('Tab')
}

async function savedDate(page: Page, method: string, button: string | RegExp) {
  const sent = page.waitForRequest((r) => r.method() === method && r.url().includes('/api/v1/'))
  await page.getByRole('dialog').getByRole('button', { name: button }).click()
  return (await sent).postDataJSON().start_date
}

// The API reads a full timestamp and keeps its UTC date. One date in summer time, one in winter time.
test('a manager adds an employee, with the start date picked', async ({ page }) => {
  await open(page, 'manager', `/stores/${STORE_ID}/team`)
  await page.getByRole('button', { name: 'Add employee' }).click()
  await page.getByRole('dialog').getByPlaceholder(/Jean Dupont/).fill('Jean Exemple')
  await page.getByRole('dialog').getByRole('combobox').nth(1).click()
  await page.getByRole('option', { name: 'Pharmacist' }).click()
  await pick(page, '2026-07-06')
  expect(await savedDate(page, 'POST', /link/i)).toBe('2026-07-06T00:00:00Z')
})

test('a manager corrects an employee\'s start date', async ({ page }) => {
  await open(page, 'manager', `/stores/${STORE_ID}/team`)
  await page.locator('tr', { hasText: 'Alice Smith' }).locator('button:has(.pi-pencil)').click()
  await pick(page, '2027-01-04')
  expect(await savedDate(page, 'PUT', 'Save')).toBe('2027-01-04T00:00:00Z')
})

test('an admin invites a manager, with the start date picked', async ({ page }) => {
  await open(page, 'admin', '/admin/managers')
  await page.getByRole('button', { name: 'Invite manager' }).click()
  await page.getByRole('dialog').getByPlaceholder(/Sophie Martin/).fill('Sophie Exemple')
  await page.getByRole('dialog').getByRole('combobox').first().click()
  await page.getByRole('option', { name: 'Pharmacie Exemple' }).click()
  await pick(page, '2027-01-04')
  expect(await savedDate(page, 'POST', /link/i)).toBe('2027-01-04T00:00:00Z')
})
