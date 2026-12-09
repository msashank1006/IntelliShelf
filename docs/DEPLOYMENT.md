# Deployment Preparation (Vercel + Supabase)

## SPA Routing & Build

- [vercel.json](file:///C:/ai/IntelliShelf/vercel.json) configures `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` so deep links across all 34 client routes resolve cleanly on refresh.
- Heavy routes (Three.js 3D navigation, 3D Layout Editor, Recharts analytics, QR scanner) are lazy-loaded via `React.lazy` and protected by `ErrorBoundary`.
- Environment variables are documented in [.env.example](file:///C:/ai/IntelliShelf/.env.example).

## Environment Configuration for Deployment

- **Browser Variables (Vercel):** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
- **Server-Side Secrets (Supabase Edge Functions only):** `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`

## Production Verification Commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

> Do not deploy publicly without explicit project owner approval.
