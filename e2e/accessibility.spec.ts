import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { test, expect, signInAs, mockApiCalls, MOCK_EMPLOYEE, MOCK_MANAGER, MOCK_EMPLOYEES_FULL, MOCK_PLAN_DRAFT, MOCK_SHIFTS_FULL, STORE_ID, SHIFT_ID, EMPLOYEE_ID } from './fixtures'

const DAY = '2026-03-30' // a Monday
const at = `${DAY}T08:00:00Z`
const store = { id: STORE_ID, name: 'Pharmacie Exemple', address: 'Rue Exemple 1', is_active: true, timezone: 'Europe/Brussels', created_at: at, updated_at: at }
const people = MOCK_EMPLOYEES_FULL.map((e, i) => ({ ...e, is_active: i === 0, store_name: store.name }))
const statuses = <T extends object>(names: string[], row: T) => names.map((status, i) => ({ ...row, id: `${status}-${i}`, status }))

// One row of each status, so that every colour of the app is on a page.
const DATA = {
  '/coverage-requirements': [{ id: 'c1', day_of_week: 1, start_time: '09:00', end_time: '12:00', required_count: 2, role: 'pharmacist' }],
  '/coverage': {
    total_slots: 4, gap_count: 2,
    items: ['OK', 'UNDERSTAFFED', 'OVERSTAFFED', 'MISSING_ROLE'].map((status, i) => ({
      date: DAY, start_time: `${9 + i}:00`.padStart(5, '0'), end_time: `${10 + i}:00`, required_count: 2, assigned_count: i, status, missing_role: i === 3, required_role: 'pharmacist',
    })),
  },
  '/shifts': [...MOCK_SHIFTS_FULL, { ...MOCK_SHIFTS_FULL[0], id: 's3', status: 'PUBLISHED', source: 'TEMPLATE', needs_cover: true }],
  '/assignments': ['BLOCKING', 'WARNING', 'INFO'].map((severity, i) => ({
    id: `a${i}`, store_id: STORE_ID, shift_id: i ? 'shift-002' : SHIFT_ID, employee_id: EMPLOYEE_ID, status: 'confirmed', shift_date: DAY, shift_start_time: '09:00', shift_end_time: '17:00',
    violations: [{ rule_id: 'r1', rule_type: 'max_weekly_hours', severity, message: 'Too many hours', shift_id: SHIFT_ID, employee_id: EMPLOYEE_ID }],
  })),
  '/leave-requests': { data: [{ id: 'l0', employee_id: EMPLOYEE_ID, type: 'vacation', status: 'approved', start_date: DAY, end_date: DAY }, ...statuses(['pending', 'approved', 'rejected'], { employee_id: EMPLOYEE_ID, type: 'vacation', start_date: '2026-05-04', end_date: '2026-05-08', reason: 'Family' })] },
  '/swap-requests': { data: statuses(['pending', 'accepted', 'rejected', 'cancelled'], { requester_id: 'emp-002', requester: { name: 'Bob Jones' }, target_employee_id: EMPLOYEE_ID, shift_id: SHIFT_ID, note: 'Please', created_at: at }) },
  '/rules': ['BLOCKING', 'WARNING', 'INFO'].map((severity, i) => ({ id: `r${i}`, store_id: STORE_ID, rule_type: 'max_weekly_hours', is_enabled: i !== 2, severity, description: 'A rule', configuration: { max_hours: 38 }, created_at: at, updated_at: at })),
  '/ai/insights': { data: ['COVERAGE', 'REST', 'FAIRNESS', 'COST'].map((type) => ({ id: type, type, message: 'Message', recommendation: 'Advice', confidence: 0.8 })) },
  '/admin/dashboard': {
    organization: { totalStores: 2, activeStores: 1, inactiveStores: 1 },
    users: { totalEmployees: 9, totalManagers: 2, activeEmployees: 7, pendingInvites: 1, unclaimed: 1 },
    integrity: { noStore: 1, noRole: 1, expiredTokens: 1 },
    activity: { recentStores: [{ id: STORE_ID, name: store.name, createdAt: at }], recentInvites: [{ employeeId: EMPLOYEE_ID, email: 'alice@test.com', createdAt: at }] },
  },
  '/admin/stores': { data: [store, { ...store, id: 'st2', is_active: false }], total: 2 },
  '/admin/managers': { data: people.map((p) => ({ ...p, position: 'manager' })), total: 2 },
  '/audit-logs': { data: ['create', 'update', 'delete', 'publish'].map((action) => ({ id: action, actor_id: 'u1', actor_name: 'Alice Smith', action, resource_type: 'shift', resource_id: 's1', after: {}, before: {}, created_at: at })), total: 4 },
  '/contracts': { data: [{ id: 'k1', employee_id: EMPLOYEE_ID, contract_type: 'FULL_TIME', weekly_hours: 38, start_date: DAY }], total: 1 },
  '/stores/me': { ...store, opening_hours: [{ day_of_week: 1, open_time: '09:00', close_time: '18:00' }] },
  '/public-holidays': [{ date: DAY, name: 'A holiday' }],
  '/employees': { data: people, total: 2 },
  '/plans': MOCK_PLAN_DRAFT,
}

const OPTIONS = {
  employee_positions: [{ value: 'employee', label: 'Employee' }],
  job_roles:          [{ value: 'pharmacist', label: 'Pharmacist' }],
  leave_types:        [{ value: 'vacation', label: 'Vacation' }],
  rule_types:         ['MAX_HOURS', 'MIN_REST', 'NO_OVERLAP', 'COVERAGE', 'ROLE'].map((value) => ({ value, label: value })),
  rule_severities:    ['BLOCKING', 'WARNING', 'INFO'].map((value) => ({ value, label: value })),
  days_of_week:       [1, 2, 3, 4, 5, 6, 0].map((value) => ({ value, label: `day ${value}` })),
  shift_statuses: [], assignment_statuses: [], plan_states: [],
}

const pages = {
  manager:  ['planner', 'schedule', 'coverage', 'leave/approve', 'swaps/approve', 'team', 'rules', 'config', 'templates'].map((p) => `/stores/${STORE_ID}/${p}`),
  employee: ['today', 'my-week', 'leave'].map((p) => `/stores/${STORE_ID}/${p}`),
  admin:    ['', '/stores', '/managers', '/employees', '/audit-logs', '/contracts'].map((p) => `/admin${p}`),
  nobody:   ['/login', '/no-such-page'],
}

async function open(page: Page, who: string, path: string, locale = 'en') {
  await page.clock.setFixedTime(new Date(`${DAY}T12:00:00`))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  if (who !== 'nobody') {
    await signInAs(page, { ...(who === 'employee' ? MOCK_EMPLOYEE : MOCK_MANAGER), position: who, locale } as typeof MOCK_MANAGER)
    await mockApiCalls(page, { '/options': OPTIONS, ...DATA })
  }
  await page.goto(path)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(500) // fades
}

// What a screen reader cannot name. axe accepts a placeholder as a name, and PrimeVue names a list after
// the value chosen in it: neither says what the field is for.
const unnamed = (page: Page) => page.evaluate(() => {
  const text = (ids: string | null) => (ids ?? '').split(' ').map((id) => document.getElementById(id)?.textContent?.trim() ?? '').join('')
  const visible = (e: Element) => e.getClientRects().length > 0 && !e.closest('[aria-hidden="true"]')
  const fields = [...document.querySelectorAll<HTMLInputElement>('input:not([type=hidden]), textarea, select, [role=combobox]')].filter((e) => {
    const chosen = [e.textContent?.trim(), e.getAttribute('placeholder')]
    const label = e.getAttribute('aria-label')
    return !text(e.getAttribute('aria-labelledby')) && ![...(e.labels ?? [])].some((l) => l.textContent?.trim()) && (!label || (e.getAttribute('role') === 'combobox' && chosen.includes(label)))
  })
  const buttons = [...document.querySelectorAll('button, a[href]')].filter((e) =>
    !e.textContent?.trim() && !e.querySelector('img[alt]:not([alt=""])') && !e.getAttribute('aria-label') && !e.getAttribute('title') && !text(e.getAttribute('aria-labelledby')))
  return [...fields, ...buttons].filter(visible).map((e) => e.outerHTML.slice(0, 200))
})

for (const [who, paths] of Object.entries(pages)) {
  for (const path of paths) {
    test(`text can be read, and fields and buttons have a name, on ${path.replace(STORE_ID, 'id')} (${who})`, async ({ page }) => {
      await open(page, who, path)
      const { violations } = await new AxeBuilder({ page }).withRules('color-contrast').analyze()
      const unreadable = violations.flatMap((v) => v.nodes).map((n) => {
        const { fgColor, bgColor, contrastRatio } = n.any[0].data
        return `${contrastRatio} ${fgColor} on ${bgColor}: ${n.html.slice(0, 160)}`
      })
      expect(unreadable).toEqual([])
      expect(await unnamed(page)).toEqual([])
    })
  }
}

// What is too small to tap, or cut off by the box it is in. A list or a checkbox is tapped on its frame or its
// label; a link inside a sentence has the height of the text; a number field's arrows only repeat its keyboard.
const hardToTap = (page: Page) => page.evaluate(() => {
  const MIN = 44
  return [...document.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [role=combobox], [role=tab], .p-datatable-sortable-column')].flatMap((e) => {
    const target = e.closest<HTMLElement>('.p-select, label') ?? e
    const { width, height, right, bottom } = target.getBoundingClientRect()
    if (!width || e.closest('[aria-hidden="true"], .p-hidden-accessible') || getComputedStyle(target).display === 'inline') return []
    const arrow = target.matches('.p-inputnumber-button')
    const small = !arrow && (Math.round(width) < MIN || Math.round(height) < MIN)
    let cut = arrow && bottom > target.closest('.p-inputnumber')!.getBoundingClientRect().bottom + 1
    // What a sliding box holds can be brought into view, if the box itself is not cut off. A hidden one only cuts.
    for (let box = target.parentElement, edge = right; box; box = box.parentElement) {
      const { overflowX } = getComputedStyle(box)
      if (overflowX === 'visible') continue
      const end = box.getBoundingClientRect().right
      if (overflowX !== 'hidden') edge = end
      else if (edge > end + 1) cut = true
    }
    return small || cut ? [`${cut ? 'cut off ' : ''}${Math.round(width)}x${Math.round(height)} ${target.outerHTML.slice(0, 160)}`] : []
  })
})

const forms: [string, string, string][] = [
  ['manager',  `/stores/${STORE_ID}/rules`,     'button:has-text("New Rule")'],
  ['manager',  `/stores/${STORE_ID}/team`,      'button:has-text("Add employee")'],
  ['manager',  `/stores/${STORE_ID}/team`,      'tr:has-text("Alice Smith") button:has(.pi-calendar)'],
  ['manager',  `/stores/${STORE_ID}/config`,    'button:has-text("Add requirement")'],
  ['manager',  `/stores/${STORE_ID}/templates`, 'button:has-text("Add")'],
  ['manager',  `/stores/${STORE_ID}/schedule`,  'main button:has-text("Generate")'],
  ['employee', `/stores/${STORE_ID}/leave`,     'main button:has(.pi-plus)'],
  ['employee', `/stores/${STORE_ID}/my-week`,   'button:has(.pi-file-pdf)'],
  ['employee', `/stores/${STORE_ID}/my-week`,   'button:has-text("Request Swap")'],
  ['admin',    '/admin/stores',                 'main button:has(.pi-plus)'],
  ['admin',    '/admin/managers',               'button:has-text("Invite manager")'],
]
for (const [who, path, button] of forms) {
  test(`fields have a name in the form of ${path.replace(STORE_ID, 'id')} opened by ${button}`, async ({ page }) => {
    await open(page, who, path)
    await page.locator(button).first().click()
    await expect(page.getByRole('dialog').or(page.locator('.p-drawer')).first()).toBeVisible()
    expect(await unnamed(page)).toEqual([])
  })
}

for (const [who, paths] of Object.entries(pages)) {
  for (const path of paths) {
    test(`everything can be tapped on a phone and a tablet, on ${path.replace(STORE_ID, 'id')} (${who})`, async ({ page }) => {
      for (const width of [390, 768]) {
        await page.setViewportSize({ width, height: 844 })
        await open(page, who, path)
        expect(await hardToTap(page), `${width} px`).toEqual([])
      }
    })
  }
}
for (const [who, path, button] of forms) {
  test(`everything can be tapped on a phone in the form of ${path.replace(STORE_ID, 'id')} opened by ${button}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await open(page, who, path)
    await page.locator(button.replace(':has-text("Generate")', '[aria-label="Generate"]')).first().click()
    await expect(page.getByRole('dialog').or(page.locator('.p-drawer')).first()).toBeVisible()
    await page.waitForTimeout(500) // it slides in
    expect(await hardToTap(page)).toEqual([])
  })
}

test('the rule form is in French, and each field is named by its label', async ({ page }) => {
  await open(page, 'manager', `/stores/${STORE_ID}/rules`, 'fr')
  await expect(page.locator('tbody').getByText('Bloquante')).toBeVisible()
  await page.getByRole('button', { name: 'Nouvelle règle' }).click()
  const form = page.locator('.p-drawer')
  await form.getByRole('button', { name: 'Enregistrer' }).click()
  await expect(form.getByText('Le type est obligatoire')).toBeVisible()
  await expect(form.getByRole('combobox', { name: 'Sévérité' })).toHaveText('Avertissement')
  for (const [type, field] of [['Heures max', 'Heures max par semaine'], ['Repos min', 'Repos minimum entre deux quarts (heures)'], ['Couverture', "Nombre minimum d'employés par quart"], ['Rôle', 'Qualification requise']]) {
    await form.getByRole('combobox', { name: 'Type' }).click()
    await page.getByRole('option', { name: type }).click()
    await expect(form.getByLabel(field)).toBeVisible()
  }
  expect(await unnamed(page)).toEqual([])
})

// axe does not look at icons: these sit on a shift filled with the colour of its worst violation.
test('the icons on a shift are as readable as its text', async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${DAY}T12:00:00`))
  await signInAs(page, MOCK_MANAGER)
  await mockApiCalls(page, DATA)
  await page.goto(`/stores/${STORE_ID}/planner`)
  const icons = page.locator('.fc-event:not(.fc-bg-event) .pi')
  await expect(icons).not.toHaveCount(0)
  for (const icon of await icons.all()) await expect(icon).toHaveCSS('color', 'rgb(255, 255, 255)')
})

test('the palest grey text can be read on our darkest light grey', async ({ page }) => {
  await page.goto('/login')
  await page.evaluate(() => document.body.insertAdjacentHTML('afterbegin', '<p id="grey" class="text-gray-400 bg-gray-100">Text</p>'))
  const { violations } = await new AxeBuilder({ page }).include('#grey').withRules('color-contrast').analyze()
  expect(violations).toEqual([])
})

for (const width of [360, 390]) {
  test(`the opening and closing times stay on one line on a ${width} px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await open(page, 'manager', `/stores/${STORE_ID}/config`)
    const [opens, closes] = await page.locator('input[type=time]').evaluateAll((times) => times.map((e) => e.getBoundingClientRect().top))
    expect(opens).toBe(closes)
  })
}
