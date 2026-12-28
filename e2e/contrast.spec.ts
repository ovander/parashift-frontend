import { AxeBuilder } from '@axe-core/playwright'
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

const pages = {
  manager:  ['planner', 'schedule', 'coverage', 'leave/approve', 'swaps/approve', 'team', 'rules', 'config', 'templates'].map((p) => `/stores/${STORE_ID}/${p}`),
  employee: ['today', 'my-week', 'leave'].map((p) => `/stores/${STORE_ID}/${p}`),
  admin:    ['', '/stores', '/managers', '/employees', '/audit-logs', '/contracts'].map((p) => `/admin${p}`),
  nobody:   ['/login', '/no-such-page'],
}

for (const [who, paths] of Object.entries(pages)) {
  for (const path of paths) {
    test(`text can be read on ${path.replace(STORE_ID, 'id')} (${who})`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(`${DAY}T12:00:00`))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      if (who !== 'nobody') {
        await signInAs(page, { ...(who === 'employee' ? MOCK_EMPLOYEE : MOCK_MANAGER), position: who } as typeof MOCK_MANAGER)
        await mockApiCalls(page, DATA)
      }
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(500) // fades
      const { violations } = await new AxeBuilder({ page }).withRules('color-contrast').analyze()
      const unreadable = violations.flatMap((v) => v.nodes).map((n) => {
        const { fgColor, bgColor, contrastRatio } = n.any[0].data
        return `${contrastRatio} ${fgColor} on ${bgColor}: ${n.html.slice(0, 160)}`
      })
      expect(unreadable).toEqual([])
    })
  }
}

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
