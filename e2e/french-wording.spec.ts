import { test, expect, signInAs, mockApiCalls, MOCK_EMPLOYEE, MOCK_MANAGER, STORE_ID, EMPLOYEE_ID, MOCK_PLAN_DRAFT } from './fixtures'
import type { Page } from '@playwright/test'

const TODAY = '2026-03-30' // a Monday
const person = { id: EMPLOYEE_ID, name: 'Alice Exemple', position: 'employee', job_role: 'pharmacist_assistant', store_id: STORE_ID }

async function open(page: Page, user: typeof MOCK_EMPLOYEE, path: string) {
  await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00`))
  await signInAs(page, { ...user, locale: 'fr' } as typeof MOCK_EMPLOYEE)
  await mockApiCalls(page, {
    '/shifts': [{
      id: 's1', store_id: STORE_ID, date: TODAY, start_time: '09:00', end_time: '12:00', role: 'pharmacist',
      required_count: 1, status: 'DRAFT', source: 'TEMPLATE', needs_cover: false,
    }],
    '/assignments':    [{ id: 'a1', store_id: STORE_ID, shift_id: 's1', employee_id: EMPLOYEE_ID, shift_date: TODAY, violations: [] }],
    '/employees':      { data: [person], total: 1 },
    '/leave-requests': { data: [{ id: 'l1', employee_id: EMPLOYEE_ID, type: 'vacation', status: 'approved', start_date: '2026-05-04', end_date: '2026-05-08' }] },
    '/swap-requests':  { data: [{ id: 'w1', status: 'pending', requester_id: 'r1', requester: { name: 'Colette Exemple' }, target_employee_id: EMPLOYEE_ID }] },
    '/plans':          MOCK_PLAN_DRAFT,
    '/options':        {
      employee_positions: [{ value: 'employee', label: 'Employee' }], job_roles: [{ value: 'pharmacist', label: 'Pharmacist' }],
      leave_types: [], rule_types: [], rule_severities: [], days_of_week: [], shift_statuses: [], assignment_statuses: [], plan_states: [],
    },
  })
  await page.goto(`/stores/${STORE_ID}/${path}`)
}

test('an employee reads statuses, the swap request and the menu in French', async ({ page }) => {
  await open(page, MOCK_EMPLOYEE, 'today')
  await expect(page.getByTestId('today-panel').getByText('Brouillon', { exact: true })).toBeVisible()
  await expect(page.locator('nav').first().getByText('Employé', { exact: true })).toBeVisible()
  await expect(page.locator('nav').first()).not.toContainText(/\bvv/)
  await expect(page.getByRole('button', { name: 'Réduire la navigation' })).toBeVisible()

  await page.getByTestId('tab-bar').getByRole('button', { name: 'Demandes' }).click()
  const requests = page.getByTestId('requests-panel')
  await expect(requests.getByText('Colette Exemple souhaite échanger son quart')).toBeVisible()
  await expect(requests.getByText('Approuvé', { exact: true })).toBeVisible()

  await page.goto(`/stores/${STORE_ID}/leave`)
  await expect(page.getByText('Approuvé', { exact: true })).toBeVisible()
})

test('a manager reads roles, positions and swap statuses in French', async ({ page }) => {
  await open(page, MOCK_MANAGER, 'team')
  const row = page.getByRole('row').filter({ hasText: 'Alice Exemple' })
  await expect(row.getByText('Assistant(e) en pharmacie', { exact: true })).toBeVisible()
  await expect(row.getByText('Employé', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Ajouter un employé' }).click()
  await expect(page.getByPlaceholder('ex. Jean Dupont')).toBeVisible()
  await page.getByRole('dialog').getByText('Sélectionner un rôle…').click()
  await expect(page.getByRole('option', { name: 'Pharmacien(ne)' })).toBeVisible()

  await page.goto(`/stores/${STORE_ID}/swaps/approve`)
  await expect(page.getByText('En attente', { exact: true })).toBeVisible()
})

test('the coverage arrows name the period they move by', async ({ page }) => {
  await open(page, MOCK_MANAGER, 'coverage')
  await expect(page.getByRole('button', { name: 'Semaine précédente' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Semaine suivante' })).toBeVisible()
  await page.getByRole('button', { name: 'Mois', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Mois précédent' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mois suivant' })).toBeVisible()
})

test('the generate dialog counts the weeks it covers', async ({ page }) => {
  await open(page, MOCK_MANAGER, 'schedule')
  await page.getByRole('button', { name: 'Générer' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: '1 semaine', exact: true }).click()
  await expect(dialog).toContainText('(1 semaine)')
  await dialog.getByRole('button', { name: '4 semaines', exact: true }).click()
  await expect(dialog).toContainText('(4 semaines)')
})

test('publishing does not promise a notification', async ({ page }) => {
  await open(page, MOCK_MANAGER, 'schedule')
  await expect(page.getByText('Brouillon', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Publier la semaine' }).click()
  await expect(page.getByRole('dialog')).toContainText('Vous allez publier le planning de la semaine du 2026-03-30')
  await expect(page.getByRole('dialog')).not.toContainText(/notif/i)
})

test('the planning finds an employee by the job title it shows', async ({ page }) => {
  await open(page, MOCK_MANAGER, 'schedule')
  const row = page.getByText('Assistant(e) en pharmacie', { exact: true })
  await expect(row).toBeVisible()
  await page.getByPlaceholder('Rechercher un employé').fill('assistant(e) en')
  await expect(row).toBeVisible()
  await page.getByPlaceholder('Rechercher un employé').fill('caissier')
  await expect(row).toBeHidden()
})
