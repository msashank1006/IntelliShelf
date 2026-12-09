# Changelog

All notable changes to **IntelliShelf** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0-frontend] - 2026-12-09

### Added

- Complete 32-route frontend application covering Public (7), Auth/Onboarding (5), Student Portal (9), and Librarian Portal (11).
- Provisional IntelliShelf SVG brand suite (`public/brand/logo-light.svg`, `logo-dark.svg`, `logo-compact.svg`, `favicon.svg`).
- 102-book demonstration catalog across 17 academic subjects with 238 uniquely identified physical copies (`src/data/books.ts`, `src/data/copies.ts`).
- 3-floor library layout (`src/data/libraryLayout.ts`) shared across Three.js 3D navigation (`src/features/library-3d/Library3DScene.tsx`), A* pathfinding (`src/features/navigation/pathfinding.ts`), and the 2D/3D Layout Editor (`src/pages/admin/LayoutEditorPage.tsx`).
- Versioned QR payload codec (`src/features/qr/qrCodec.ts`), student QR scanner (`src/pages/student/QRScannerPage.tsx`), and librarian QR generator (`src/pages/admin/QRGeneratorPage.tsx`).
- Unified Zustand demonstration store (`src/stores/useLibraryStore.ts`) synchronizing favorites, loans, returns, reservations, recommendations, QR checkpoints, and layout edits across all portals.
- Comprehensive Vitest unit/integration tests and 32-route Playwright Chromium verification suite.
