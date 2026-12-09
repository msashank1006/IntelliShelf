// IntelliShelf Server-Side AI Librarian Edge Function (Deno / Supabase Edge Functions)
// - Strictly verifies authenticated JWT via supabase.auth.getUser()
// - Enforces persistent per-user PostgreSQL rate limits (check_ai_rate_limit RPC)
// - Handles private loans/reservations deterministically under RLS (no PII sent to external AI)
// - Grounds catalog, copy availability, rack/shelf & rule queries via validated Gemini Function Calling
// - Never exposes GEMINI_API_KEY, service keys, system prompts, or raw SQL

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { runGroundedGeminiChat, type ChatTurnInput } from './geminiClient.ts'
import {
  buildDeterministicPrivateAccountReply,
  isUuid,
  resolveBookRecordsByKeysOrUuids,
} from './retrieval.ts'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface AssistantRequestBody {
  action?: 'chat' | 'health'
  message?: string
  sessionId?: string
  history?: Array<{ role?: string; content?: string }>
  recentBookIds?: string[]
  persist?: boolean
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
    const configuredModel = Deno.env.get('GEMINI_MODEL')

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: 'Server configuration missing.' }, 500)
    }

    const authHeader = req.headers.get('Authorization') ?? ''
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return jsonResponse({ error: 'Authentication required.' }, 401)
    }

    const body = (await req.json().catch(() => ({}))) as AssistantRequestBody

    if (body.action === 'health') {
      if (!geminiApiKey) {
        return jsonResponse({ status: 'gemini-not-configured', configured: false, models: [] }, 503)
      }
      const modelsRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
        headers: { 'x-goog-api-key': geminiApiKey },
      })
      if (!modelsRes.ok) {
        return jsonResponse(
          { status: 'upstream-error', httpStatus: modelsRes.status, configured: true },
          502,
        )
      }
      const modelsJson = (await modelsRes.json()) as {
        models?: Array<{
          name?: string
          displayName?: string
          supportedGenerationMethods?: string[]
          inputTokenLimit?: number
          outputTokenLimit?: number
        }>
      }
      const generateModels = (modelsJson.models ?? [])
        .filter(
          (m) =>
            m.supportedGenerationMethods?.includes('generateContent') && m.name?.includes('gemini'),
        )
        .map((m) => ({
          id: (m.name ?? '').replace(/^models\//, ''),
          displayName: m.displayName,
          inputTokenLimit: m.inputTokenLimit,
          outputTokenLimit: m.outputTokenLimit,
        }))

      return jsonResponse({
        status: 'ok',
        configured: true,
        activeModel: configuredModel || 'gemini-3.5-flash-lite',
        models: generateModels,
      })
    }

    const rawMessage = typeof body.message === 'string' ? body.message.trim() : ''
    if (!rawMessage || rawMessage.length > 600) {
      return jsonResponse({ error: 'Query must be between 1 and 600 characters.' }, 400)
    }

    // Persistent per-user rate limiting (12 req/min, 150 req/day) to protect Free-tier quotas
    const { data: rateData, error: rateErr } = await supabase.rpc('check_ai_rate_limit', {
      p_max_per_minute: 12,
      p_max_per_day: 150,
    })
    if (rateErr) {
      return jsonResponse({ error: 'Unable to verify AI rate limit quota.' }, 500)
    }
    const rateStatus = rateData as {
      allowed?: boolean
      reason?: string
      retry_after_seconds?: number
      minute_remaining?: number
      day_remaining?: number
    } | null
    if (rateStatus && rateStatus.allowed === false) {
      return jsonResponse(
        {
          status: 'rate-limited',
          error:
            rateStatus.reason === 'daily_limit_exceeded'
              ? 'Daily Free-tier AI limit reached for your account. Please try again later.'
              : `Too many rapid AI requests. Please wait ${rateStatus.retry_after_seconds ?? 30}s and retry.`,
          retryAfterSeconds: rateStatus.retry_after_seconds ?? 30,
        },
        429,
      )
    }

    const sanitizedHistory: ChatTurnInput[] = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter(
            (h): h is { role: 'user' | 'assistant'; content: string } =>
              (h?.role === 'user' || h?.role === 'assistant') &&
              typeof h.content === 'string' &&
              h.content.trim().length > 0,
          )
          .map((h) => ({ role: h.role, content: h.content.trim().slice(0, 350) }))
      : []

    const recentBookKeys = Array.isArray(body.recentBookIds)
      ? body.recentBookIds.filter((id): id is string => typeof id === 'string').slice(0, 6)
      : []

    // 1. Check private personal account queries FIRST — handled deterministically inside Supabase RLS
    const privateAccountResult = await buildDeterministicPrivateAccountReply(
      supabase,
      user.id,
      rawMessage,
    )

    let replyText = ''
    let modelUsed = 'supabase-rls-private'
    let groundingSource: 'gemini-db-grounded' | 'supabase-account-rls' = 'supabase-account-rls'
    let referencedBooks = privateAccountResult?.books ?? []
    let bookReasons = privateAccountResult?.bookReasons ?? {}

    if (privateAccountResult) {
      replyText = privateAccountResult.reply
    } else {
      // 2. Grounded Gemini AI execution with controlled tool calling
      if (!geminiApiKey) {
        return jsonResponse(
          {
            status: 'gemini-not-configured',
            error: 'Server Gemini API secret (GEMINI_API_KEY) is not configured.',
          },
          503,
        )
      }

      const recentBooks = await resolveBookRecordsByKeysOrUuids(supabase, recentBookKeys)

      try {
        const geminiResult = await runGroundedGeminiChat({
          supabase,
          apiKey: geminiApiKey,
          preferredModel: configuredModel,
          userMessage: rawMessage,
          history: sanitizedHistory,
          recentBooks,
        })
        replyText = geminiResult.reply
        modelUsed = geminiResult.modelUsed
        groundingSource = 'gemini-db-grounded'
        referencedBooks = geminiResult.referencedBooks
        bookReasons = geminiResult.bookReasons
      } catch (err) {
        const httpStatus = (err as { httpStatus?: number }).httpStatus ?? 502
        if (httpStatus === 429) {
          return jsonResponse(
            {
              status: 'rate-limited',
              error:
                'Gemini Free-tier rate limit temporarily reached. Please retry in a few seconds.',
              retryAfterSeconds: 20,
            },
            429,
          )
        }
        const msg =
          err instanceof Error
            ? err.message.replace(/AIza[A-Za-z0-9_-]{10,}/g, '[redacted]')
            : 'Unknown upstream failure'
        return jsonResponse(
          {
            status: 'upstream-error',
            upstreamStatus: httpStatus,
            detail: msg.slice(0, 220),
            error:
              httpStatus === 504
                ? 'Gemini response timed out. Please retry your question.'
                : 'Unable to obtain a Gemini response right now.',
          },
          502,
        )
      }
    }

    const referencedBookKeys = referencedBooks.map((b) => b.bookKey)
    const referencedBookUuids = referencedBooks.map((b) => b.bookUuid)

    // 3. Persist conversation messages atomically under RLS when a valid owned sessionId is supplied
    let persistedSessionId: string | null = null
    if (body.persist !== false && typeof body.sessionId === 'string' && isUuid(body.sessionId)) {
      const { data: ownedSession } = await supabase
        .from('chat_sessions')
        .select('id, title')
        .eq('id', body.sessionId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (ownedSession) {
        persistedSessionId = ownedSession.id
        await supabase.from('chat_messages').insert([
          {
            session_id: ownedSession.id,
            user_id: user.id,
            role: 'user',
            content: rawMessage,
            referenced_book_ids: [],
          },
          {
            session_id: ownedSession.id,
            user_id: user.id,
            role: 'assistant',
            content: replyText,
            referenced_book_ids: referencedBookUuids,
          },
        ])

        const nextTitle =
          ownedSession.title === 'New Library Session' || ownedSession.title === 'Library Inquiry'
            ? rawMessage.slice(0, 48)
            : ownedSession.title
        await supabase
          .from('chat_sessions')
          .update({ title: nextTitle, updated_at: new Date().toISOString() })
          .eq('id', ownedSession.id)
      }
    }

    return jsonResponse({
      status: 'ok',
      reply: replyText,
      modelUsed,
      groundingSource,
      referencedBookIds: referencedBookKeys,
      referencedBooks: referencedBooks.map((b) => ({
        bookKey: b.bookKey,
        title: b.title,
        author: b.author,
        category: b.category,
        availableCopies: b.availableCopies,
        totalCopies: b.totalCopies,
        floorCode: b.floorCode,
        rackCode: b.rackCode,
        shelfNumber: b.shelfNumber,
      })),
      bookReasons,
      sessionId: persistedSessionId,
      rateLimitRemaining: rateStatus?.minute_remaining ?? null,
    })
  } catch (err) {
    return jsonResponse(
      {
        error: err instanceof Error ? err.message : 'Unexpected Edge Function error.',
      },
      500,
    )
  }
})
