import { expect, test } from '@playwright/test'

test.describe('Phase 3 Core Security & Route Verification', () => {
  test('protects student and librarian portals behind authentication when Supabase Auth is active', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    await page.goto('/login')
    const liveAuth = await page.getByText('Supabase Auth Active').isVisible()
    if (!liveAuth) {
      return
    }

    for (const protectedRoute of [
      '/student/dashboard',
      '/student/library',
      '/student/notifications',
      '/student/scan',
      '/admin/dashboard',
      '/admin/students',
      '/admin/transactions',
      '/admin/notifications',
      '/admin/settings',
    ]) {
      await page.goto(protectedRoute)
      await expect(page).toHaveURL(/\/login/, { timeout: 10_000 })
    }

    expect(consoleErrors).toEqual([])
  })

  test('renders public catalog, 3D navigation, and login views cleanly on port 5174', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => consoleErrors.push(err.message))

    await page.goto('/explore')
    await expect(page.locator('#main-content')).toBeVisible()

    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()

    await page.goto('/login')
    await expect(page.getByRole('heading', { name: 'Sign in to IntelliShelf' })).toBeVisible()

    expect(consoleErrors).toEqual([])
  })
})
