import { test, expect, signInAs, mockApiCalls, MOCK_EMPLOYEE, STORE_ID, EMPLOYEE_ID } from './fixtures'

const shift = (id: string, date: string, start_time: string, end_time: string) => ({
  id, store_id: STORE_ID, date, start_time, end_time, role: 'pharmacist_assistant',
  required_count: 1, status: 'PUBLISHED', source: 'TEMPLATE', needs_cover: false,
})
const assignment = (id: string, shift_id: string, employee_id: string, shift_date: string) => ({
  id, store_id: STORE_ID, shift_id, employee_id, shift_date, violations: [],
})

for (const width of [320, 360, 390, 768]) {
  test.describe(`My week at ${width} px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-03-30T12:00:00')) // a Monday
      await page.setViewportSize({ width, height: 844 })
      await signInAs(page, { ...MOCK_EMPLOYEE, locale: 'fr' } as typeof MOCK_EMPLOYEE)
      await mockApiCalls(page, {
        '/shifts':      [shift('s1', '2026-03-30', '09:00', '12:00'), shift('s2', '2026-03-30', '13:00', '17:00')],
        '/assignments': [
          assignment('a1', 's1', EMPLOYEE_ID, '2026-03-30'),
          assignment('a2', 's2', EMPLOYEE_ID, '2026-03-30'),
          assignment('a3', 's1', 'colleague', '2026-03-30'),
        ],
        '/employees':   { data: [{ id: 'colleague', name: 'Colette Exemple', job_role: 'pharmacist', position: 'employee', store_id: STORE_ID }] },
      })
      await page.goto(`/stores/${STORE_ID}/my-week`)
    })

    test('the seven days share one row, and nothing overflows', async ({ page }) => {
      const days = page.locator('[data-day]')
      await expect(days).toHaveCount(7)
      const boxes = await days.evaluateAll((els) => els.map((e) => {
        const r = e.getBoundingClientRect()
        return { top: r.top, width: r.width, height: r.height, overflow: e.scrollWidth - e.clientWidth }
      }))
      expect(new Set(boxes.map((b) => b.top)).size).toBe(1)
      for (const b of boxes) {
        expect(b.height).toBeLessThan(130)
        expect(b.height).toBeGreaterThanOrEqual(44)
        // Seven 44 px targets do not fit in 320 px; WCAG 2.2 AA asks for 24.
        expect(b.width).toBeGreaterThanOrEqual(width >= 360 ? 44 : 24)
        expect(b.overflow).toBeLessThanOrEqual(0)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      // The first shift is in view without scrolling.
      await expect(page.getByRole('button', { name: 'Confirmer le poste' }).first()).toBeInViewport({ ratio: 1 })
    })

    test('buttons are at least 44 px high, and the job title is in French', async ({ page }) => {
      await expect(page.getByText('Assistant(e) en pharmacie')).toHaveCount(2)
      for (const name of ['Semaine précédente', 'Semaine suivante', 'Confirmer le poste', 'Demander un échange', 'Colette Exemple']) {
        const box = await page.getByRole('button', { name }).first().boundingBox()
        expect(box!.height, name).toBeGreaterThanOrEqual(44)
        expect(box!.width, name).toBeGreaterThanOrEqual(44)
      }
    })
  })
}
