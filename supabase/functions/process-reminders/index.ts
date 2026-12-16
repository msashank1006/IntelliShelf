// IntelliShelf Phase 3 — Automated Due-Date & Overdue Reminder Processor
// Executes duplicate-proof 5-day, 1-day, due-date, and overdue reminders in PostgreSQL
// and dispatches email notifications when RESEND_API_KEY + REMINDER_FROM_EMAIL are configured.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    const fromEmail = Deno.env.get('REMINDER_FROM_EMAIL')
    const cronSecret = Deno.env.get('REMINDER_CRON_SECRET')

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Server Supabase secrets are missing.' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const authHeader = req.headers.get('Authorization') ?? ''
    const cronHeader = req.headers.get('x-cron-secret') ?? ''
    const isCronAuthorized = Boolean(cronSecret && cronHeader === cronSecret)

    const adminClient = createClient(supabaseUrl, serviceRoleKey)

    if (!isCronAuthorized) {
      const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      })
      const {
        data: { user },
        error: userErr,
      } = await callerClient.auth.getUser()

      if (userErr || !user) {
        return new Response(JSON.stringify({ error: 'Authentication required.' }), {
          status: 401,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        })
      }

      const { data: roleRow } = await adminClient
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle()

      if (roleRow?.role !== 'librarian') {
        return new Response(
          JSON.stringify({ error: 'Forbidden: librarian privileges required.' }),
          {
            status: 403,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          },
        )
      }
    }

    const { data: summary, error: rpcErr } = await adminClient.rpc(
      'process_due_date_reminders_and_overdues',
    )
    if (rpcErr) throw rpcErr

    const emailConfigured = Boolean(resendApiKey && fromEmail)
    let emailsSent = 0
    let emailErrors = 0

    if (emailConfigured) {
      const { data: pendingEmails } = await adminClient
        .from('loan_reminders')
        .select('id, reminder_type, notification_id, student_id')
        .eq('email_status', 'skipped_no_provider')
        .limit(50)

      for (const item of pendingEmails ?? []) {
        try {
          const [{ data: profile }, { data: notif }] = await Promise.all([
            adminClient
              .from('profiles')
              .select('email, full_name')
              .eq('id', item.student_id)
              .maybeSingle(),
            item.notification_id
              ? adminClient
                  .from('notifications')
                  .select('title, message')
                  .eq('id', item.notification_id)
                  .maybeSingle()
              : Promise.resolve({ data: null }),
          ])

          if (!profile?.email || !notif) continue

          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [profile.email],
              subject: `[IntelliShelf] ${notif.title}`,
              text: `Hello ${profile.full_name},\n\n${notif.message}\n\nManage your loans in IntelliShelf -> My Library.`,
            }),
          })

          if (res.ok) {
            await adminClient
              .from('loan_reminders')
              .update({ email_status: 'sent', email_error: null })
              .eq('id', item.id)
            emailsSent += 1
          } else {
            const errBody = await res.text()
            await adminClient
              .from('loan_reminders')
              .update({ email_status: 'failed', email_error: errBody.slice(0, 300) })
              .eq('id', item.id)
            emailErrors += 1
          }
        } catch (err) {
          emailErrors += 1
          await adminClient
            .from('loan_reminders')
            .update({
              email_status: 'failed',
              email_error: err instanceof Error ? err.message : 'Email dispatch error',
            })
            .eq('id', item.id)
        }
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        summary,
        emailDelivery: {
          configured: emailConfigured,
          emailsSent,
          emailErrors,
          status: emailConfigured ? 'active' : 'in_app_only_missing_resend_secrets',
        },
      }),
      {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      },
    )
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Reminder processor failed.' }),
      {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      },
    )
  }
})
