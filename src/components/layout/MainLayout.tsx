import { Outlet } from 'react-router-dom'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'

/**
 * Root shell layout providing persistent navigation, main landmark, and footer.
 */
export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--is-bg)] text-[var(--is-text)]">
      <Navbar />
      <main id="main-content" className="flex-1 py-10 sm:py-12">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
