import { expect, test } from '@playwright/test'

const STAFF_EMAIL = process.env.STAFF_VERIFY_EMAIL || ''
const STAFF_PASSWORD = process.env.STAFF_VERIFY_PASSWORD || ''

test.describe('Dedicated Library Staff Authentication Verification', () => {
  test('allows LIB001 login exclusively via /admin/login and blocks /login access', async ({
    page,
  }) => {
    test.skip(!STAFF_EMAIL || !STAFF_PASSWORD, 'Ephemeral staff verification env not set')

    // 1. Attempting staff login via student /login must be rejected
    await page.goto('/login')
    await page.getByLabel('College Email').fill(STAFF_EMAIL)
    await page.getByLabel('Password', { exact: true }).fill(STAFF_PASSWORD)
    await page.getByRole('button', { name: 'Sign In' }).click()

    await expect(
      page.getByText(/must sign in through the dedicated Library Staff Portal/i),
    ).toBeVisible({ timeout: 15_000 })
    await expect(page).toHaveURL(/\/login/)

    // 2. Logging in via dedicated /admin/login succeeds and loads Staff Dashboard + Profile
    await page.goto('/admin/login')
    await page.getByLabel('Staff Email').fill(STAFF_EMAIL)
    await page.getByLabel('Staff Password', { exact: true }).fill(STAFF_PASSWORD)
    await page.getByRole('button', { name: 'Sign In to Staff Portal' }).click()

    await expect(page).toHaveURL(/\/admin\/dashboard/, { timeout: 20_000 })
    await expect(
      page.getByRole('heading', { name: /Welcome, Library Administrator/i }),
    ).toBeVisible({
      timeout: 15_000,
    })
    await expect(page.getByText(/LIB001 · Librarian/i).first()).toBeVisible()

    // 3. Staff profile page displays LIB001 and Library Administrator
    await page.goto('/admin/settings')
    await expect(page.getByLabel('Staff Full Name')).toHaveValue('Library Administrator')
    await expect(page.getByLabel('Employee ID')).toHaveValue('LIB001')
  })
})
