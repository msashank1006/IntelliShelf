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
npx supabase functions deploy process-reminders

# Configure server-side secrets on Supabase (never in .env.local VITE_*)
npx supabase secrets set GEMINI_API_KEY=<your-gemini-api-key>
npx supabase secrets set RESEND_API_KEY=<your-resend-api-key> REMINDER_FROM_EMAIL="IntelliShelf Library <library@yourdomain.edu>"
```

### Custom SMTP Setup (Eliminates Supabase 2-emails/hour Rate Limit)

Without Custom SMTP, Supabase Auth falls back to its built-in mailer (strictly limited to 2 emails/hour). Configure a verified domain with Resend so registration OTPs, password recovery emails, and `process-reminders` (5-day, 1-day, and due-date return notices) all use reliable delivery:

1. In [Resend](https://resend.com), verify your sending domain (e.g., `yourdomain.edu`) and create an API key.
2. In **Supabase Dashboard -> Authentication -> Email -> SMTP Settings**, turn on **Enable Custom SMTP** and set:
   - **Host:** `smtp.resend.com`
   - **Port:** `465`
   - **Username:** `resend`
   - **Password:** `<your-resend-api-key>`
   - **Sender email:** `library@yourdomain.edu`
   - **Sender name:** `IntelliShelf Library`
3. Run `npx supabase secrets set RESEND_API_KEY=<your-resend-api-key> REMINDER_FROM_EMAIL="IntelliShelf Library <library@yourdomain.edu>"` so `process-reminders` delivers scheduled return reminder emails alongside in-app notifications.
4. Keep **Confirm email** enabled (`enable_confirmations = true`) — never disable verification.

## 4. Provision First Librarian Account & Secure Password Setup

Public self-registration (`/signup`) always provisions `student` privileges via `handle_new_user()`. Staff accounts cannot be created publicly and must sign in exclusively at `/admin/login`.

1. **Create or select the staff user** in **Supabase Dashboard → Authentication → Users** (use a real, accessible email address if email verification or self-service password recovery is required).
2. **Set or reset the staff password securely** in **Supabase Dashboard → Authentication → Users → `<staff-user>` → Reset Password / Update User** (never commit passwords or tokens into SQL migrations or `.env.example`).
3. **Assign the authorized librarian role and staff profile** in the Supabase SQL Editor:

```sql
insert into public.user_roles (user_id, role)
values ('<auth-user-uuid>', 'librarian')
on conflict (user_id) do update set role = 'librarian';

delete from public.student_profiles where user_id = '<auth-user-uuid>';

insert into public.librarian_profiles (user_id, staff_code, title, desk_location)
values ('<auth-user-uuid>', 'LIB001', 'Librarian', 'Main Circulation Desk')
on conflict (user_id) do update
set staff_code = excluded.staff_code,
    title = excluded.title,
    desk_location = excluded.desk_location;
```

4. **Promote additional staff securely** from an authenticated librarian session via the `admin-provision-librarian` Edge Function.
