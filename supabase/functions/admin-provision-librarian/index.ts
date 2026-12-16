// IntelliShelf Privileged Librarian Provisioning Edge Function
// Only an existing authenticated librarian may promote or provision another staff account.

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

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return new Response(JSON.stringify({ error: 'Server secrets missing.' }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const authHeader = req.headers.get('Authorization') ?? ''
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

    const adminClient = createClient(supabaseUrl, serviceRoleKey)
    const { data: callerRole } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()

    if (callerRole?.role !== 'librarian') {
      return new Response(JSON.stringify({ error: 'Forbidden: librarian privileges required.' }), {
        status: 403,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const body = (await req.json()) as {
      targetUserId?: string
      staffCode?: string
      title?: string
      deskLocation?: string
    }
    if (!body.targetUserId || !body.staffCode) {
      return new Response(JSON.stringify({ error: 'targetUserId and staffCode are required.' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const { error: roleErr } = await adminClient.from('user_roles').upsert({
      user_id: body.targetUserId,
      role: 'librarian',
      assigned_by: user.id,
    })
    if (roleErr) throw roleErr

    const { error: staffErr } = await adminClient.from('librarian_profiles').upsert({
      user_id: body.targetUserId,
      staff_code: body.staffCode,
      title: body.title ?? 'Librarian',
      desk_location: body.deskLocation ?? 'Main Circulation Desk',
    })
    if (staffErr) throw staffErr

    await adminClient.from('student_profiles').delete().eq('user_id', body.targetUserId)

    await adminClient.from('audit_logs').insert({
      actor_id: user.id,
      action: 'PROVISION_LIBRARIAN',
      entity_table: 'user_roles',
      entity_id: body.targetUserId,
      details: { staff_code: body.staffCode },
    })

    return new Response(JSON.stringify({ ok: true, userId: body.targetUserId }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Provisioning failed.' }),
      {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      },
    )
  }
})
