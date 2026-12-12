import { test, expect } from '../../support/test'
import { ADMIN_ROLES } from '../../support/env'
import { openDashboard } from '../../support/dashboard'
import { trackStudent } from '../../support/scenario'
import { captureApi, fillStudentForm } from '../../support/ui'

for (const role of ADMIN_ROLES) {
  test.describe(`dashboard quick actions (${role})`, () => {
    test.use({ role })

    test("today's session count includes this run's groups", async ({ page, scenario }) => {
      void scenario // groups with a session today must exist before reading the count
      await openDashboard(page)
      const widget = page.getByRole('region', { name: 'Quick actions' }).getByText("Today's Sessions").locator('..')
      // The widget shows 0 while the overview loads, so poll until the real count arrives.
      await expect.poll(async () => Number((await widget.innerText()).match(/\d+/)?.[0] ?? 0)).toBeGreaterThanOrEqual(2)
    })

    test('Quick Register creates a student', async ({ page, scenario }) => {
      await openDashboard(page)
      await page.getByRole('button', { name: /Quick Register/ }).first().click()
      const dialog = page.getByRole('dialog', { name: 'Quick Register Student' })
      const name = `${scenario.tag}-quick-${test.info().retry}-${role}`
      await fillStudentForm(dialog, name)
      const student = await captureApi<{ id: number }>(page, 'POST', /\/crm\/students\/?$/, () =>
        dialog.getByRole('button', { name: 'Create Student' }).click(),
      )
      // Tracked, so the run's purge removes it (a soft-deleted profile 404s, backend techno-terminal#366).
      trackStudent(scenario.tag, student.id)
      await expect(page.getByText('Student registered successfully')).toBeVisible()
      await expect(dialog).toBeHidden()
    })

    test('Create Payment opens finance and Quick Reports opens reports', async ({ page }) => {
      await openDashboard(page)
      await page.getByRole('button', { name: /Create Payment/ }).first().click()
      await expect(page).toHaveURL(/\/finance$/)
      await openDashboard(page)
      await page.getByRole('button', { name: /Quick Reports/ }).first().click()
      await expect(page).toHaveURL(/\/reports$/)
    })
  })
}
