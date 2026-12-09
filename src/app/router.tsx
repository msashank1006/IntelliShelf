import { BookOpen, Bot, Compass, QrCode, ShieldCheck } from 'lucide-react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/components/layout'
import { FoundationHomePage } from '@/pages/FoundationHomePage'
import { ModulePlaceholderPage } from '@/pages/ModulePlaceholderPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

/**
 * Defines foundational IntelliShelf routes wrapped in shared layout shells.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<FoundationHomePage />} />
          <Route
            path="discovery"
            element={
              <ModulePlaceholderPage
                badge="Phase 2 · Planned"
                badgeVariant="blue"
                title="Smart Book Discovery"
                description="Real-time availability, shelf location previews, and smart filtering will be implemented in the upcoming discovery phase."
                featureDirectory="src/features/discovery"
                icon={BookOpen}
              />
            }
          />
          <Route
            path="navigation-3d"
            element={
              <ModulePlaceholderPage
                badge="Phase 3 · Planned"
                badgeVariant="teal"
                title="Interactive 3D Indoor Navigation"
                description="Interactive floor plans, rack highlighting, and shortest-path shelf guidance powered by Three.js and React Three Fiber."
                featureDirectory="src/features/navigation3d"
                icon={Compass}
              />
            }
          />
          <Route
            path="qr"
            element={
              <ModulePlaceholderPage
                badge="Phase 3 · Planned"
                badgeVariant="cyan"
                title="QR Book & Shelf Identification"
                description="Camera and deep-link QR scanning for instant book lookup, checkout eligibility, and shelf verification."
                featureDirectory="src/features/qr"
                icon={QrCode}
              />
            }
          />
          <Route
            path="assistant"
            element={
              <ModulePlaceholderPage
                badge="Phase 4 · Planned"
                badgeVariant="cyan"
                title="AI Library Assistant"
                description="Conversational book recommendations, citation guidance, and study-topic discovery."
                featureDirectory="src/features/assistant"
                icon={Bot}
              />
            }
          />
          <Route
            path="librarian"
            element={
              <ModulePlaceholderPage
                badge="Phase 5 · Planned"
                badgeVariant="neutral"
                title="Librarian Management Console"
                description="Catalog curation, inventory reconciliation, shelf mapping, and circulation tools."
                featureDirectory="src/features/librarian"
                icon={ShieldCheck}
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
