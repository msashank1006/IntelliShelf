# Deployment Preparation (Vercel)

## SPA Routing & Build

- [vercel.json](file:///C:/ai/IntelliShelf/vercel.json) configures `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` so deep links across all 32 client routes resolve cleanly on refresh.
- Heavy routes (Three.js 3D navigation, 3D Layout Editor, Recharts analytics, QR scanner) are lazy-loaded via `React.lazy` and protected by `ErrorBoundary`.
- Environment variables are documented in [.env.example](file:///C:/ai/IntelliShelf/.env.example).

## Production Verification Commands

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

> Do not deploy publicly without explicit project owner approval. Future backend integration will configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and a server-side Gemini API proxy endpoint.
