# IntelliShelf Architecture

## High-Level Layers

1. **Presentation (`src/pages`, `src/layouts`, `src/components`)**
   - Public pages use `MainLayout` (`Navbar`, `<main>`, `Footer`).
   - Student and Librarian portals share `PortalLayout` with collapsible sidebar, top search bar, theme switcher, and unread alert badge.
   - Heavy 3D (`NavigatePage`, `LayoutEditorPage`), charting (`AdminDashboardPage`, `AnalyticsPage`), and QR scanner (`QRScannerPage`) routes are code-split with `React.lazy`, `Suspense`, and `ErrorBoundary`.
2. **Domain Logic (`src/features`)**
   - `books/catalogUtils.ts`: search, multi-facet filtering, copy availability summaries, and content-based recommendation scoring.
   - `navigation/pathfinding.ts`: multi-floor A* pathfinding, obstacle intersection checks, and layout validation.
   - `qr/qrCodec.ts`: versioned QR payload encoding and Zod validation.
   - `assistant/localAssistant.ts`: catalog-grounded demonstration assistant.
3. **State & Persistence (`src/stores`)**
   - `useThemeStore.ts`: persisted light/dark/system theme preference.
   - `useLibraryStore.ts`: unified demonstration state persisted in `localStorage` (`intellishelf-demo-state-v1`).
   - `useToastStore.ts`: ephemeral UI toast notifications.
4. **Backend Migration Contracts (`src/services/contracts.ts`)**
   - Typed interfaces (`CatalogServiceContract`, `NavigationServiceContract`, `AssistantServiceContract`, `CirculationServiceContract`) isolate UI from future Supabase and Gemini API adapters.
