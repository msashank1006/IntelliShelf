import { expect, test } from '@playwright/test'

const ALL_32_ROUTES = [
  '/',
  '/explore',
  '/books/book-001',
  '/navigate',
  '/assistant',
  '/about',
  '/non-existent-route-404',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
  '/student/dashboard',
  '/student/library',
  '/student/scan',
  '/student/recommendations',
  '/student/favorites',
  '/student/reservations',
  '/student/history',
  '/student/notifications',
  '/student/settings',
  '/admin/dashboard',
  '/admin/books',
  '/admin/copies',
  '/admin/students',
  '/admin/locations',
  '/admin/layout',
  '/admin/qr',
  '/admin/transactions',
  '/admin/reservations',
  '/admin/analytics',
  '/admin/settings',
]

test.describe('IntelliShelf Complete Frontend Verification', () => {
  test('visits all 32 routes with zero console errors or broken images', async ({ page }) => {
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(`${page.url()}: ${msg.text()}`)
      }
    })
    page.on('pageerror', (error) => {
      consoleErrors.push(`${page.url()}: ${error.message}`)
    })

    await page.setViewportSize({ width: 1440, height: 900 })

    for (const route of ALL_32_ROUTES) {
      await page.goto(route)
      await expect(page.locator('#main-content')).toBeVisible()

      const brokenImages = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'))
        return imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src)
      })
      expect(brokenImages, `Broken images on ${route}`).toEqual([])
    }

    expect(consoleErrors).toEqual([])
  })

  test('executes end-to-end discovery, 3D navigation, QR checkpoint, assistant, and captures screenshots', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /Find Smarter\. Navigate Faster\./i }),
    ).toBeVisible()
    await page.waitForTimeout(800)
    await page.screenshot({ path: 'docs/screenshots/desktop-home.png', fullPage: false })

    // Theme switching & persistence
    await page.getByRole('banner').getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.getByRole('banner').getByRole('button', { name: 'Light theme' }).click()

    // Search -> Explore -> Book Details -> Navigate to Book
    await page.goto('/explore')
    await page.getByLabel('Search books').fill('Operating System Concepts')
    await page.getByRole('link', { name: 'View Details' }).first().click()
    await expect(page).toHaveURL(/\/books\/book-/)
    await page.getByRole('button', { name: 'Navigate to Book' }).click()
    await expect(page).toHaveURL(/\/navigate/)

    await expect(page.getByText('Turn-by-Turn Directions')).toBeVisible()
    await page.waitForTimeout(600)
    await page.screenshot({ path: 'docs/screenshots/desktop-navigate-3d.png', fullPage: false })

    // Test Walkthrough and Shelf Locator modes
    await page.getByRole('button', { name: 'Walkthrough' }).click()
    await expect(page.getByText(/Simulated walkthrough/)).toBeVisible()
    await page.getByRole('button', { name: 'Shelf Locator' }).click()

    // Library Assistant
    await page.goto('/assistant')
    await page.getByRole('button', { name: 'Where is Operating System Concepts?' }).click()
    await expect(page.getByText(/Rack B1/).first()).toBeVisible()

    // QR Scanner deterministic simulation
    await page.goto('/student/scan')
    await page.getByRole('button', { name: 'Simulate Location QR Scan' }).click()
    await expect(page.getByText(/Location Checkpoint Confirmed/)).toBeVisible()
    await page.getByRole('button', { name: 'Simulate Book QR Scan' }).click()
    await expect(page.getByText(/Book QR ·/)).toBeVisible()

    // Student Dashboard & Admin Dashboard screenshots
    await page.goto('/student/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/desktop-student-dashboard.png',
      fullPage: false,
    })

    await page.goto('/admin/dashboard')
    await expect(page.getByRole('heading', { name: 'Librarian Dashboard' })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/desktop-admin-dashboard.png',
      fullPage: false,
    })

    // Tablet viewport verification (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()
    await page.waitForTimeout(500)
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(tabletOverflow).toBe(false)
    await page.screenshot({ path: 'docs/screenshots/tablet-navigate.png', fullPage: false })

    // Mobile viewport verification (390x844 and 360x800)
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/student/dashboard')
      await expect(
        page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
      ).toBeVisible()
      const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(mobileOverflow).toBe(false)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/mobile-student-dashboard.png',
      fullPage: false,
    })
    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'docs/screenshots/mobile-navigate.png', fullPage: false })
  })
})
