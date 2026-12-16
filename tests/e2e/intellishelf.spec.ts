import { expect, test, type Page } from '@playwright/test'

const PUBLIC_AND_AUTH_ROUTES = [
  '/',
  '/explore',
  '/books/book-001',
  '/navigate',
  '/assistant',
  '/about',
  '/non-existent-route-404',
  '/login',
  '/signup',
  '/register',
  '/verify-email',
  '/admin/login',
  '/forgot-password',
  '/reset-password',
  '/onboarding',
]

const STUDENT_ROUTES = [
  '/student/dashboard',
  '/student/dashboard/reading',
  '/student/dashboard/collections',
  '/student/library',
  '/student/scan',
  '/student/recommendations',
  '/student/favorites',
  '/student/reservations',
  '/student/history',
  '/student/notifications',
  '/student/settings',
]

const ADMIN_ROUTES = [
  '/admin/dashboard',
  '/admin/books',
  '/admin/copies',
  '/admin/students',
  '/admin/locations',
  '/admin/layout',
  '/admin/qr',
  '/admin/transactions',
  '/admin/renewals',
  '/admin/reservations',
  '/admin/analytics',
  '/admin/settings',
]

const STUDENT_TEST_EMAIL = process.env.E2E_STUDENT_EMAIL || 'student.a@intellishelf.test'
const LIBRARIAN_TEST_EMAIL = process.env.E2E_LIBRARIAN_EMAIL || 'librarian@intellishelf.test'
const E2E_TEST_PASSWORD = process.env.E2E_TEST_PASSWORD || ''

async function isLiveSupabaseAuth(page: Page): Promise<boolean> {
  await page.goto('/login')
  await expect(page.locator('#main-content')).toBeVisible()
  return page.getByText('Supabase Auth Active').isVisible()
}

async function signInLive(
  page: Page,
  email: string,
  password: string,
  expectedPathPrefix: '/student/' | '/admin/',
): Promise<void> {
  await page.goto(expectedPathPrefix === '/admin/' ? '/admin/login' : '/login')
  const emailLabel = expectedPathPrefix === '/admin/' ? 'Staff Email' : 'College Email'
  const passLabel = expectedPathPrefix === '/admin/' ? 'Staff Password' : 'Password'
  const btnText = expectedPathPrefix === '/admin/' ? 'Sign In to Staff Portal' : 'Sign In'
  await page.getByLabel(emailLabel).fill(email)
  await page.getByLabel(passLabel, { exact: true }).fill(password)
  await page.getByRole('button', { name: btnText }).click()
  await expect(page).toHaveURL(new RegExp(expectedPathPrefix), { timeout: 20_000 })
  await expect(page.locator('#main-content')).toBeVisible()
}

async function signOutFromPortal(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/student/dashboard')
  await page.getByRole('button', { name: 'Profile menu' }).click()
  await page
    .getByRole('menu', { name: 'Account menu' })
    .getByRole('link', { name: 'Logout' })
    .click()
  await expect(page).toHaveURL(/\/$/, { timeout: 15_000 })
  await page.waitForTimeout(500)
}

async function assertCleanRouteImages(page: Page, route: string): Promise<void> {
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll('img'))
          return imgs
            .filter((img) => {
              const inViewport = img.getBoundingClientRect().top < window.innerHeight * 1.5
              if (img.loading === 'lazy' && !inViewport && !img.complete) return false
              return !img.complete || img.naturalWidth === 0
            })
            .map((img) => img.src)
        }),
      { timeout: 10_000, message: `Broken images on ${route}` },
    )
    .toEqual([])
}

test.describe('IntelliShelf Complete Refined Frontend Verification', () => {
  test('visits all 34 routes with zero console errors or broken images', async ({ page }) => {
    test.setTimeout(120_000)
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

    // 1. Public and Auth routes
    for (const route of PUBLIC_AND_AUTH_ROUTES) {
      await page.goto(route)
      await expect(page.locator('#main-content')).toBeVisible()
      await assertCleanRouteImages(page, route)
    }

    const liveAuth = await isLiveSupabaseAuth(page)
    if (!liveAuth) {
      // Local Demo Mode fallback when .env.local is absent
      for (const route of [...STUDENT_ROUTES, ...ADMIN_ROUTES]) {
        await page.goto(route)
        await expect(page.locator('#main-content')).toBeVisible()
        await assertCleanRouteImages(page, route)
      }
      expect(consoleErrors).toEqual([])
      return
    }

    // 2. Live Auth security check: unauthenticated portal access redirects to role-appropriate login
    await page.goto('/student/dashboard')
    await expect(page).toHaveURL(/\/login/)
    await page.goto('/admin/dashboard')
    await expect(page).toHaveURL(/\/admin\/login/)

    if (!E2E_TEST_PASSWORD) {
      expect(consoleErrors).toEqual([])
      return
    }

    // 3. Authenticated Student session: verify all 11 student routes + librarian access block
    await signInLive(page, STUDENT_TEST_EMAIL, E2E_TEST_PASSWORD, '/student/')
    for (const route of STUDENT_ROUTES) {
      await page.goto(route)
      await expect(page.locator('#main-content')).toBeVisible()
      await assertCleanRouteImages(page, route)
    }
    await page.goto('/admin/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Librarian Authorization Required' }),
    ).toBeVisible()

    // 4. Authenticated Librarian session: verify all 11 admin routes
    await signOutFromPortal(page)
    await signInLive(page, LIBRARIAN_TEST_EMAIL, E2E_TEST_PASSWORD, '/admin/')
    for (const route of ADMIN_ROUTES) {
      await page.goto(route)
      await expect(page.locator('#main-content')).toBeVisible()
      await assertCleanRouteImages(page, route)
    }

    expect(consoleErrors).toEqual([])
  })

  test('verifies workflows, light/dark modes, responsive sizes, and captures refined screenshots', async ({
    page,
  }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })

    const liveAuth = await isLiveSupabaseAuth(page)

    // 1. Desktop (1440x900) Landing Page
    await page.goto('/')
    await expect(
      page.getByRole('heading', { name: /Find Smarter\. Navigate Faster\./i }),
    ).toBeVisible()
    await page.waitForTimeout(700)
    await page.screenshot({ path: 'docs/screenshots/desktop-home.png', fullPage: false })

    // 2. Explore Books & Book Details
    await page.goto('/explore')
    await expect(page.getByRole('heading', { name: 'Explore Books' })).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-explore.png', fullPage: false })

    await page.getByLabel('Search books').fill('Operating System Concepts')
    await page.getByRole('link', { name: 'View Details' }).first().click()
    await expect(page).toHaveURL(/\/books\/book-/)
    await expect(page.getByRole('heading', { name: 'Operating System Concepts' })).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-book-details.png', fullPage: false })

    // 3. 3D Navigation Overview, Walkthrough, Shelf Locator, and Dark Mode
    await page.getByRole('button', { name: 'Navigate to Book' }).click()
    await expect(page).toHaveURL(/\/navigate/)
    await expect(page.getByText('Turn-by-Turn Directions')).toBeVisible()
    await page.waitForTimeout(700)
    await page.screenshot({ path: 'docs/screenshots/desktop-navigate-3d.png', fullPage: false })

    await page.getByRole('button', { name: 'Walkthrough' }).click()
    await expect(page.getByText(/Simulated walkthrough/)).toBeVisible()
    await page.waitForTimeout(400)
    await page.screenshot({
      path: 'docs/screenshots/desktop-navigate-walkthrough.png',
      fullPage: false,
    })

    await page.getByRole('button', { name: 'Shelf Locator' }).click()
    await page.waitForTimeout(500)
    await page.screenshot({
      path: 'docs/screenshots/desktop-navigate-shelf-locator.png',
      fullPage: false,
    })

    // Dark Mode Navigation Check
    await page.getByRole('banner').getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.getByRole('button', { name: 'Overview' }).click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: 'docs/screenshots/desktop-navigate-dark.png', fullPage: false })
    await page.getByRole('banner').getByRole('button', { name: 'Light theme' }).click()

    // 4. Library Assistant
    await page.goto('/assistant')
    await page
      .getByRole('button', { name: 'Where is Operating System Concepts?', exact: true })
      .click()
    await expect(page.getByText(/Rack B1/).first()).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-assistant.png', fullPage: false })

    if (liveAuth && !E2E_TEST_PASSWORD) {
      return
    }

    if (liveAuth) {
      await signInLive(page, STUDENT_TEST_EMAIL, E2E_TEST_PASSWORD, '/student/')
      await expect(page.getByText('Supabase PostgreSQL · Live Realtime')).toBeVisible()

      // 4b. Authenticated Live Gemini AI Librarian + Navigation + Light/Dark + Reload Persistence
      await page.goto('/assistant')
      await expect(page.getByText(/Gemini 3\.5 Flash-Lite/i).first()).toBeVisible()
      await expect(page.getByText('Syncing...')).not.toBeVisible({ timeout: 10_000 })
      await page.getByRole('button', { name: 'New Conversation' }).click()
      await expect(
        page.getByRole('heading', { name: /Ask IntelliShelf About Books/i }),
      ).toBeVisible()
      await page
        .getByRole('button', { name: 'Where is Operating System Concepts?', exact: true })
        .click()
      await expect(page.getByText(/Querying IntelliShelf database & Gemini/i)).not.toBeVisible({
        timeout: 30_000,
      })
      await expect(
        page.getByText(/gemini-3\.5-flash-lite · Catalog Grounded/i).first(),
      ).toBeVisible({
        timeout: 15_000,
      })
      await expect(page.getByText(/Rack B1/i).first()).toBeVisible()
      await expect(page.getByRole('button', { name: 'Navigate' }).first()).toBeVisible()
      await expect(page.getByRole('button', { name: 'Reserve' }).first()).toBeVisible()
      await page.screenshot({
        path: 'docs/screenshots/desktop-assistant-gemini.png',
        fullPage: false,
      })

      await page.getByRole('banner').getByRole('button', { name: 'Dark theme' }).click()
      await expect(page.locator('html')).toHaveClass(/dark/)
      await page.waitForTimeout(250)
      await page.screenshot({
        path: 'docs/screenshots/desktop-assistant-dark.png',
        fullPage: false,
      })
      await page.getByRole('banner').getByRole('button', { name: 'Light theme' }).click()

      await page.reload()
      await expect(page.getByText(/Operating System Concepts/i).first()).toBeVisible({
        timeout: 15_000,
      })
      await page.getByRole('button', { name: 'Navigate' }).first().click()
      await expect(page).toHaveURL(/\/navigate\?bookId=book-031/)
      await expect(page.getByText('Turn-by-Turn Directions')).toBeVisible()
      // Return to Assistant & clean up synthetic test session
      await page.goto('/assistant')
      await expect(page.getByText(/Gemini 3\.5 Flash-Lite/i).first()).toBeVisible()
      const delBtn = page
        .getByRole('button', { name: /Delete conversation Where is Operating System Concepts/i })
        .first()
      if (await delBtn.isVisible()) {
        await delBtn.click()
      }
    }

    // 5. QR Scanner
    await page.goto('/student/scan')
    await page.getByRole('button', { name: 'Simulate Location QR Scan' }).click()
    await expect(page.getByText(/Location Checkpoint Confirmed/)).toBeVisible()
    await page.getByRole('button', { name: 'Simulate Book QR Scan' }).click()
    await expect(page.getByText(/Book QR ·/)).toBeVisible()
    await page.screenshot({ path: 'docs/screenshots/desktop-qr-scanner.png', fullPage: false })

    // 6. Student Dashboard (Overview, Continue Reading, Discover Collections) Light + Dark + Child Nav
    await page.goto('/student/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    const studentSidebarLinks = page
      .getByRole('navigation', { name: 'Primary sidebar links' })
      .getByRole('link')
    await expect(studentSidebarLinks).toHaveCount(6)

    // Verify expandable Dashboard child links in expanded sidebar mode
    await page.getByRole('button', { name: 'Expand sidebar' }).click()
    const dashboardChildRegion = page.getByRole('region', { name: 'Dashboard sub-navigation' })
    await expect(dashboardChildRegion).toBeVisible()
    await expect(dashboardChildRegion.getByRole('link', { name: 'Overview' })).toBeVisible()
    await expect(dashboardChildRegion.getByRole('link', { name: 'Continue Reading' })).toBeVisible()
    await expect(
      dashboardChildRegion.getByRole('link', { name: 'Discover Collections' }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Collapse sidebar' }).click()

    // Notification Bell dropdown
    await page.getByRole('button', { name: /Notifications/i }).click()
    await expect(page.getByRole('dialog', { name: 'Notifications dropdown' })).toBeVisible()
    await page.keyboard.press('Escape')

    await page.screenshot({
      path: 'docs/screenshots/desktop-student-dashboard.png',
      fullPage: false,
    })

    await page.getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-student-dashboard-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    // 6b. Continue Reading subpage (/student/dashboard/reading) — carousel selection + progress update + Light/Dark
    await page
      .getByRole('navigation', { name: 'Dashboard sections' })
      .getByRole('link', { name: 'Continue Reading' })
      .click()
    await expect(page).toHaveURL(/\/student\/dashboard\/reading/)
    await expect(page.getByRole('heading', { name: /Your next chapter awaits/i })).toBeVisible()
    const nextReadingBtn = page.getByRole('button', { name: 'Next book in reading queue' })
    if (await nextReadingBtn.isEnabled()) {
      await nextReadingBtn.click()
    }
    await page.getByRole('button', { name: '+10%' }).click()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-continue-reading.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-continue-reading-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    // 6c. Discover Collections subpage (/student/dashboard/collections) — filtering, View Collection & Light/Dark
    await page
      .getByRole('navigation', { name: 'Dashboard sections' })
      .getByRole('link', { name: 'Discover Collections' })
      .click()
    await expect(page).toHaveURL(/\/student\/dashboard\/collections/)
    await expect(page.getByRole('heading', { name: 'Discover Curated Collections' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Handpicked for You' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'GATE Preparation Collection' })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/desktop-discover-collections.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    await page.waitForTimeout(250)
    await page.screenshot({
      path: 'docs/screenshots/desktop-discover-collections-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()
    await page
      .getByRole('button', { name: /View Collection/i })
      .first()
      .click()
    await expect(page.getByRole('button', { name: 'All Collections' })).toBeVisible()
    await page.getByRole('button', { name: 'All Collections' }).click()

    // Consolidated My Library 5-tab workspace + legacy redirect check
    await page.goto('/student/favorites')
    await expect(page).toHaveURL(/\/student\/library\?tab=favorites/)
    await expect(page.getByRole('heading', { name: 'My Library' })).toBeVisible()
    await page.getByRole('tab', { name: /Reservations/i }).click()
    await expect(page).toHaveURL(/\/student\/library\?tab=reservations/)
    await page.getByRole('tab', { name: /Reading Lists/i }).click()
    await page.getByRole('tab', { name: /Borrowing History/i }).click()
    await page.getByRole('tab', { name: /Currently Borrowed/i }).click()
    await page.screenshot({ path: 'docs/screenshots/desktop-my-library.png', fullPage: false })

    // 7. Laptop (1280x800), Tablet (768x1024), Mobile (390x844 & 360x800) Overflow Checks (while student signed in)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/student/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false)

    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()
    await page.waitForTimeout(500)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
    ).toBe(false)
    await page.screenshot({ path: 'docs/screenshots/tablet-navigate.png', fullPage: false })

    for (const [width, height] of [
      [390, 844],
      [360, 800],
    ]) {
      await page.setViewportSize({ width, height })
      for (const route of [
        '/student/dashboard',
        '/student/dashboard/reading',
        '/student/dashboard/collections',
      ]) {
        await page.goto(route)
        await expect(page.locator('#main-content')).toBeVisible()
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
          `Horizontal overflow on ${route} at ${width}x${height}`,
        ).toBe(false)
      }
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/student/dashboard')
    await expect(
      page.getByRole('heading', { name: 'Top 10 Personalized Book Picks' }),
    ).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Mobile bottom navigation' })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/mobile-student-dashboard.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await page.waitForTimeout(200)
    await page.screenshot({
      path: 'docs/screenshots/mobile-student-dashboard-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    await page.goto('/student/dashboard/reading')
    await expect(page.getByRole('heading', { name: /Your next chapter awaits/i })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/mobile-continue-reading.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await page.waitForTimeout(200)
    await page.screenshot({
      path: 'docs/screenshots/mobile-continue-reading-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    await page.goto('/student/dashboard/collections')
    await expect(page.getByRole('heading', { name: 'Discover Curated Collections' })).toBeVisible()
    await page.screenshot({
      path: 'docs/screenshots/mobile-discover-collections.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Dark theme' }).click()
    await page.waitForTimeout(200)
    await page.screenshot({
      path: 'docs/screenshots/mobile-discover-collections-dark.png',
      fullPage: false,
    })
    await page.getByRole('button', { name: 'Light theme' }).click()

    await page.goto('/navigate')
    await expect(page.getByRole('heading', { name: '3D Library Navigation' })).toBeVisible()
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'docs/screenshots/mobile-navigate.png', fullPage: false })

    if (liveAuth) {
      await page.goto('/assistant')
      await expect(page.getByRole('heading', { name: 'Library Assistant' })).toBeVisible()
      await expect(page.getByText(/Gemini 3\.5 Flash-Lite/i).first()).toBeVisible({
        timeout: 10_000,
      })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
        'Horizontal overflow on /assistant at 390x844',
      ).toBe(false)
      await page.screenshot({
        path: 'docs/screenshots/mobile-assistant-gemini.png',
        fullPage: false,
      })
    }

    // 8. Librarian Dashboard (8-item sidebar + sub-nav tabs) & Layout Editor
    if (liveAuth) {
      await signOutFromPortal(page)
      await signInLive(page, LIBRARIAN_TEST_EMAIL, E2E_TEST_PASSWORD, '/admin/')
      await expect(page.getByText('Supabase PostgreSQL · Live Realtime')).toBeVisible()
    } else {
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto('/admin/dashboard')
    }

    await expect(page.getByRole('heading', { name: 'Librarian Dashboard' })).toBeVisible()
    const adminSidebarLinks = page
      .getByRole('navigation', { name: 'Primary sidebar links' })
      .getByRole('link')
    await expect(adminSidebarLinks).toHaveCount(8)
    await page.screenshot({
      path: 'docs/screenshots/desktop-admin-dashboard.png',
      fullPage: false,
    })

    await page.goto('/admin/books')
    await expect(page.getByRole('navigation', { name: 'Section sub-navigation' })).toBeVisible()

    await page.goto('/admin/layout')
    await expect(page.getByRole('heading', { name: '3D Library Layout Editor' })).toBeVisible()
    await page.waitForTimeout(600)
    await page.screenshot({ path: 'docs/screenshots/desktop-layout-editor.png', fullPage: false })
  })

  test('maintains persistent student and librarian sessions across navigation, reloads, tabs, and reopen', async ({
    browser,
    page,
  }) => {
    test.setTimeout(90_000)
    const liveAuth = await isLiveSupabaseAuth(page)
    if (!liveAuth || !E2E_TEST_PASSWORD) {
      return
    }

    await page.setViewportSize({ width: 1440, height: 900 })

    // 1. Student Login -> Public Pages Navbar Check -> Reload -> Second Tab -> Browser Reopen -> Logout
    await signInLive(page, STUDENT_TEST_EMAIL, E2E_TEST_PASSWORD, '/student/')
    for (const publicRoute of [
      '/',
      '/explore',
      '/books/book-001',
      '/navigate',
      '/assistant',
      '/about',
    ]) {
      await page.goto(publicRoute)
      await expect(page.getByRole('banner').getByRole('link', { name: 'Dashboard' })).toBeVisible()
      await expect(page.getByRole('banner').getByRole('button', { name: 'Logout' })).toBeVisible()
      await expect(page.getByRole('banner').getByText('Aarav')).toBeVisible()
      await expect(page.getByRole('banner').getByRole('button', { name: 'Login' })).toHaveCount(0)
      await expect(
        page.getByRole('banner').getByRole('button', { name: 'Student Demo' }),
      ).toHaveCount(0)
    }

    // Visiting /login while authenticated redirects back to Student Dashboard
    await page.goto('/login')
    await expect(page).toHaveURL(/\/student\/dashboard/)

    // Browser reload preserves session
    await page.reload()
    await expect(page).toHaveURL(/\/student\/dashboard/)
    await expect(page.getByRole('heading', { name: /Welcome back, Aarav/i })).toBeVisible()

    // Second tab shares persisted session cleanly
    const secondTab = await page.context().newPage()
    await secondTab.goto('http://localhost:5174/student/library')
    await expect(secondTab.getByRole('heading', { name: 'My Library' })).toBeVisible()
    await secondTab.close()

    // Simulated browser close & reopen via storageState
    const savedState = await page.context().storageState()
    const reopenedContext = await browser.newContext({ storageState: savedState })
    const reopenedPage = await reopenedContext.newPage()
    await reopenedPage.goto('http://localhost:5174/student/dashboard')
    await expect(reopenedPage.getByRole('heading', { name: /Welcome back, Aarav/i })).toBeVisible()

    // Logout from public Navbar clears auth & user-cached state cleanly
    await reopenedPage.goto('http://localhost:5174/')
    await reopenedPage.getByRole('banner').getByRole('button', { name: 'Logout' }).click()
    await expect(
      reopenedPage.getByRole('banner').getByRole('button', { name: 'Login' }),
    ).toBeVisible()
    await reopenedPage.goto('http://localhost:5174/student/dashboard')
    await expect(reopenedPage).toHaveURL(/\/login/)
    await reopenedContext.close()

    // 2. Librarian persistence across reload & public pages
    const libContext = await browser.newContext()
    const libPage = await libContext.newPage()
    await libPage.setViewportSize({ width: 1440, height: 900 })
    await signInLive(libPage, LIBRARIAN_TEST_EMAIL, E2E_TEST_PASSWORD, '/admin/')
    await libPage.goto('http://localhost:5174/')
    await expect(
      libPage.getByRole('banner').getByRole('link', { name: 'Dashboard' }),
    ).toHaveAttribute('href', '/admin/dashboard')
    await libPage.getByRole('banner').getByRole('link', { name: 'Dashboard' }).click()
    await expect(libPage).toHaveURL(/\/admin\/dashboard/)
    await libPage.reload()
    await expect(libPage.getByRole('heading', { name: 'Librarian Dashboard' })).toBeVisible()
    await libContext.close()
  })
})
