# Supabase Setup & Migration Guide

## Prerequisites

- Supabase account / project (or Docker Desktop if running the local Supabase CLI stack)
- Node.js 22+ and npm

## 1. Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```dotenv
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>
```

## 2. Link & Push Migrations + Seed Data

```powershell
# Authenticate Supabase CLI
npx supabase login

# Link to your remote project
npx supabase link --project-ref <your-project-ref>

# Push SQL migrations (schema, RLS, storage, realtime)
npx supabase db push

# Seed 102 books, 238 physical copies, QR registry & single-floor 3D layout
# Run supabase/seed.sql in Supabase Studio SQL Editor or via psql
```

## 3. Deploy Edge Functions & Server Secrets

```powershell
# Deploy secure server-side Edge Functions
npx supabase functions deploy ai-assistant
npx supabase functions deploy admin-provision-librarian

# Configure Gemini API key strictly on Supabase servers (never in .env.local VITE_*)
npx supabase secrets set GEMINI_API_KEY=<your-gemini-api-key>
```

## 4. Provision First Librarian Account

Register a standard user via `/register`, then run in the Supabase SQL Editor using your dashboard admin session:

```sql
insert into public.user_roles (user_id, role)
values ('<auth-user-uuid>', 'librarian')
on conflict (user_id) do update set role = 'librarian';

insert into public.librarian_profiles (user_id, staff_code, title)
values ('<auth-user-uuid>', 'LIB-001', 'Chief Librarian')
on conflict (user_id) do nothing;
```
