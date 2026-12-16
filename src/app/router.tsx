import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Container } from '@/components/layout'
import { MainLayout } from '@/components/layout/MainLayout'
import { ErrorBoundary, Skeleton } from '@/components/ui'
import {
  AdaptivePortalLayout,
  LibrarianPortalShell,
  StudentPortalShell,
} from '@/layouts/PortalWrappers'
import { AboutPage } from '@/pages/AboutPage'
import { AssistantPage } from '@/pages/AssistantPage'
import {
  ForgotPasswordPage,
  LoginPage,
  OnboardingPage,
  RegisterPage,
  ResetPasswordPage,
  StaffLoginPage,
  VerifyEmailPage,
} from '@/pages/AuthPages'
import { BookDetailsPage } from '@/pages/BookDetailsPage'
import { ExplorePage } from '@/pages/ExplorePage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

// Lazy-loaded heavy feature routes (Three.js, Recharts, QR)
const NavigatePage = lazy(() =>
  import('@/pages/NavigatePage').then((m) => ({ default: m.NavigatePage })),
)
const StudentDashboardPage = lazy(() =>
  import('@/pages/student/StudentDashboardPage').then((m) => ({
    default: m.StudentDashboardPage,
  })),
)
const ContinueReadingPage = lazy(() =>
  import('@/pages/student/ContinueReadingPage').then((m) => ({
    default: m.ContinueReadingPage,
  })),
)
const DiscoverCollectionsPage = lazy(() =>
  import('@/pages/student/DiscoverCollectionsPage').then((m) => ({
    default: m.DiscoverCollectionsPage,
  })),
)
const MyLibraryPage = lazy(() =>
  import('@/pages/student/MyLibraryPage').then((m) => ({ default: m.MyLibraryPage })),
)
const QRScannerPage = lazy(() =>
  import('@/pages/student/QRScannerPage').then((m) => ({ default: m.QRScannerPage })),
)
const RecommendationsPage = lazy(() =>
  import('@/pages/student/RecommendationsPage').then((m) => ({
    default: m.RecommendationsPage,
  })),
)
const NotificationsPage = lazy(() =>
  import('@/pages/student/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
)
const StudentSettingsPage = lazy(() =>
  import('@/pages/student/StudentSettingsPage').then((m) => ({
    default: m.StudentSettingsPage,
  })),
)

const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
)
const ManageBooksPage = lazy(() =>
  import('@/pages/admin/ManageBooksPage').then((m) => ({ default: m.ManageBooksPage })),
)
const ManageCopiesPage = lazy(() =>
  import('@/pages/admin/ManageCopiesPage').then((m) => ({ default: m.ManageCopiesPage })),
)
const ManageStudentsPage = lazy(() =>
  import('@/pages/admin/ManageStudentsPage').then((m) => ({ default: m.ManageStudentsPage })),
)
const ManageLocationsPage = lazy(() =>
  import('@/pages/admin/ManageLocationsPage').then((m) => ({ default: m.ManageLocationsPage })),
)
const LayoutEditorPage = lazy(() =>
  import('@/pages/admin/LayoutEditorPage').then((m) => ({ default: m.LayoutEditorPage })),
)
const QRGeneratorPage = lazy(() =>
  import('@/pages/admin/QRGeneratorPage').then((m) => ({ default: m.QRGeneratorPage })),
)
const TransactionsPage = lazy(() =>
  import('@/pages/admin/TransactionsPage').then((m) => ({ default: m.TransactionsPage })),
)
const OverdueRenewalsPage = lazy(() =>
  import('@/pages/admin/OverdueRenewalsPage').then((m) => ({ default: m.OverdueRenewalsPage })),
)
const AdminReservationsPage = lazy(() =>
  import('@/pages/admin/AdminReservationsPage').then((m) => ({
    default: m.AdminReservationsPage,
  })),
)
const AnalyticsPage = lazy(() =>
  import('@/pages/admin/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
)
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })),
)

function RouteFallback() {
  return (
    <Container size="xl" className="space-y-4 py-8">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-80 w-full" />
    </Container>
  )
}

function LazyBoundary({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>{children}</Suspense>
    </ErrorBoundary>
  )
}

/**
 * Complete 32-route IntelliShelf router across Public, Auth, Student, and Librarian portals.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Landing & Auth Routes */}
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />

          {/* Auth & Onboarding */}
          <Route path="login" element={<LoginPage />} />
          <Route path="signup" element={<RegisterPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
          <Route path="admin/login" element={<StaffLoginPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route path="onboarding" element={<OnboardingPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Shared Discovery Routes — Persistent Portal Shell when authenticated, Public Shell for guests */}
        <Route element={<AdaptivePortalLayout />}>
          <Route path="explore" element={<ExplorePage />} />
          <Route path="books/:bookId" element={<BookDetailsPage />} />
          <Route
            path="navigate"
            element={
              <LazyBoundary>
                <NavigatePage />
              </LazyBoundary>
            }
          />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="about" element={<AboutPage />} />
        </Route>

        {/* Student Portal (Protected when Supabase Auth is active) */}
        <Route
          path="student"
          element={
            <ProtectedRoute requiredRole="student">
              <StudentPortalShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/student/dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <LazyBoundary>
                <StudentDashboardPage />
              </LazyBoundary>
            }
          />
          <Route
            path="dashboard/reading"
            element={
              <LazyBoundary>
                <ContinueReadingPage />
              </LazyBoundary>
            }
          />
          <Route
            path="dashboard/collections"
            element={
              <LazyBoundary>
                <DiscoverCollectionsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="library"
            element={
              <LazyBoundary>
                <MyLibraryPage />
              </LazyBoundary>
            }
          />
          <Route
            path="scan"
            element={
              <LazyBoundary>
                <QRScannerPage />
              </LazyBoundary>
            }
          />
          <Route
            path="recommendations"
            element={
              <LazyBoundary>
                <RecommendationsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="favorites"
            element={<Navigate to="/student/library?tab=favorites" replace />}
          />
          <Route
            path="reservations"
            element={<Navigate to="/student/library?tab=reservations" replace />}
          />
          <Route path="history" element={<Navigate to="/student/library?tab=history" replace />} />
          <Route
            path="notifications"
            element={
              <LazyBoundary>
                <NotificationsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="settings"
            element={
              <LazyBoundary>
                <StudentSettingsPage />
              </LazyBoundary>
            }
          />
        </Route>

        {/* Librarian Portal (Librarian Role Required when Supabase Auth is active) */}
        <Route
          path="admin"
          element={
            <ProtectedRoute requiredRole="librarian">
              <LibrarianPortalShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route
            path="dashboard"
            element={
              <LazyBoundary>
                <AdminDashboardPage />
              </LazyBoundary>
            }
          />
          <Route
            path="books"
            element={
              <LazyBoundary>
                <ManageBooksPage />
              </LazyBoundary>
            }
          />
          <Route
            path="copies"
            element={
              <LazyBoundary>
                <ManageCopiesPage />
              </LazyBoundary>
            }
          />
          <Route
            path="students"
            element={
              <LazyBoundary>
                <ManageStudentsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="locations"
            element={
              <LazyBoundary>
                <ManageLocationsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="layout"
            element={
              <LazyBoundary>
                <LayoutEditorPage />
              </LazyBoundary>
            }
          />
          <Route
            path="qr"
            element={
              <LazyBoundary>
                <QRGeneratorPage />
              </LazyBoundary>
            }
          />
          <Route
            path="transactions"
            element={
              <LazyBoundary>
                <TransactionsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="renewals"
            element={
              <LazyBoundary>
                <OverdueRenewalsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="reservations"
            element={
              <LazyBoundary>
                <AdminReservationsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="analytics"
            element={
              <LazyBoundary>
                <AnalyticsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="notifications"
            element={
              <LazyBoundary>
                <NotificationsPage />
              </LazyBoundary>
            }
          />
          <Route
            path="settings"
            element={
              <LazyBoundary>
                <AdminSettingsPage />
              </LazyBoundary>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
