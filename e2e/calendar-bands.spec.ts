import { test, expect, signInAs, mockApiCalls, MOCK_MANAGER, MOCK_EMPLOYEES_FULL, MOCK_PLAN_DRAFT, STORE_ID, EMPLOYEE_ID } from './fixtures'

const DAY = '2026-03-30' // a Monday, the day after the clocks change

// Where the pharmacies are. CI runs in UTC, where a day taken from toISOString() is right by luck.
test.use({ timezoneId: 'Europe/Brussels' })

for (const path of ['planner', 'schedule']) {
  test(`the ${path} page marks the day it shows`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${DAY}T12:00:00+02:00`))
    await signInAs(page, MOCK_MANAGER)
    await mockApiCalls(page, {
      '/employees':       { data: MOCK_EMPLOYEES_FULL },
      '/plans':           MOCK_PLAN_DRAFT,
      '/leave-requests':  { data: [{ id: 'l1', employee_id: EMPLOYEE_ID, type: 'vacation', status: 'approved', start_date: DAY, end_date: DAY }] },
      '/assignments':     [{ id: 'a1', store_id: STORE_ID, shift_id: 's1', employee_id: 'emp-002', status: 'confirmed', shift_date: DAY, shift_start_time: '09:00', shift_end_time: '12:00', violations: [] }],
      '/shifts':          [{ id: 's1', store_id: STORE_ID, date: DAY, start_time: '09:00', end_time: '12:00', role: 'TECH', required_count: 1, status: 'DRAFT', source: 'MANUAL' }],
      '/public-holidays': [{ date: DAY, name: 'A holiday' }],
    })
    await page.goto(`/stores/${STORE_ID}/${path}`)
    await expect(page.locator('.fc-event', { hasText: 'TECH' })).toBeVisible()

    // No "no shift" dot beside the name of an employee who works that day.
    await expect(page.locator('.fc-col-header-cell', { hasText: 'Bob Jones' })).not.toContainText('·')
    if (path === 'planner') { // the publishing page is not given the leave nor the holidays
      await expect(page.locator('.fc-col-header-cell', { hasText: 'Alice Smith' })).toContainText('🌴')
      await expect(page.locator('.fc-leave')).toHaveCount(1)
      await expect(page.locator('.fc-holiday')).toHaveCount(2)
    }
  })
}
