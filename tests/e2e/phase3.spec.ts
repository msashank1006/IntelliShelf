import { expect, test } from '@playwright/test'

test.describe('Phase 3 & Separate Auth Security Verification', () => {
  test('protects student and staff portals behind separate login gates', async ({ page }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Student Sign In' })).toBeVisible()
    const liveAuth = await page.getByText(/Supabase Auth Active/i).isVisible()
    if (!liveAuth) {
      return
    }

    for (const studentRoute of [
      '/student/dashboard',
      '/student/library',
      '/student/notifications',
      '/student/scan',
    ]) {
      await page.goto(studentRoute)
      await expect(page).toHaveURL(/\/login/, { timeout: 10_000 })
    }

    for (const staffRoute of [
      '/admin/dashboard',
      '/admin/students',
      '/admin/transactions',
      '/admin/renewals',
      '/admin/notifications',
      '/admin/settings',
    ]) {
      await page.goto(staffRoute)
      await expect(page).toHaveURL(/\/admin\/login/, { timeout: 10_000 })
    }

    expect(consoleErrors).toEqual([])
  })

  test('renders independent auth pages, Golden Key OTP UI, Explore QR modal, and footer staff link cleanly', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    // Home page footer contains discreet Library Staff Portal link
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Library Staff Portal' })).toHaveAttribute(
      'href',
      '/admin/login',
    )

    // Separate Student Signup & Golden Key OTP verification page
    await page.goto('/signup')
    await expect(
      page.getByRole('heading', { name: 'Create Your IntelliShelf Student Account' }),
    ).toBeVisible()

    await page.goto('/verify-email?email=student@college.edu')
    await expect(page.getByRole('heading', { name: 'Verify Your College Email' })).toBeVisible()
    await expect(page.getByLabel('Verification digit 1 of 6')).toBeVisible()

    // Dedicated Library Staff Login page without public registration
    await page.goto('/admin/login')
    await expect(page.getByRole('heading', { name: 'Library Staff Portal Sign In' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Create student account' })).toHaveCount(0)

    // Explore Books includes read-only QR Scanner modal
    await page.goto('/explore')
    await page.getByRole('button', { name: /Scan Book \/ Shelf QR/i }).click()
    await expect(page.getByRole('dialog', { name: 'Scan Book or Shelf QR' })).toBeVisible()

    // 3D Navigation
    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()

    expect(consoleErrors).toEqual([])
  })
})
