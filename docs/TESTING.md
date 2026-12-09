# Testing & Quality Assurance

## Automated Unit & Integration Tests (`Vitest` + `Testing Library`)

Run with `npm test`:

- `src/features/books/catalogUtils.test.ts`: 100+ book dataset verification, search/filtering, and recommendation scoring.
- `src/features/navigation/pathfinding.test.ts`: Multi-floor A* pathfinding, accessible elevator routing, unreachable target handling, and default layout validation.
- `src/features/qr/qrCodec.test.ts`: Versioned QR encoding/decoding and unsafe payload rejection.
- `src/stores/useLibraryStore.test.ts`: Borrowing/return availability sync, reservation duplicate prevention and cancellation release, QR roundtrip, and layout-to-navigation sync.
- `src/stores/useThemeStore.test.ts` & `src/components/ui/ThemeToggle.test.tsx`: Theme store & UI toggle behavior.

## End-to-End Browser Suite (`Playwright Chromium`)

Run with `npm run test:e2e -- --workers=1`:

- Visits all **32 primary routes** verifying render integrity, zero console errors, zero page errors, and zero broken `<img>` elements.
- Exercises search, book details, 3D navigation (`Overview`, `Walkthrough`, `Shelf Locator`), Library Assistant, deterministic QR scanning, theme persistence, and responsive layouts (`1440×900`, `768×1024`, `390×844`, `360×844`).
