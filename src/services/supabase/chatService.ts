import { requireSupabaseClient } from '@/lib/supabase/client'
import type { AssistantMessage } from '@/types/library'

export interface PersistedChatThread {
  id: string
  title: string
  updatedAt: string
  isPersisted: boolean
  messages: AssistantMessage[]
}

/**
 * Loads authenticated user's persisted chat sessions & messages from PostgreSQL under RLS.
 */
export async function fetchUserChatSessions(userId: string): Promise<PersistedChatThread[]> {
  const supabase = requireSupabaseClient()

  const [{ data: sessionRows, error: sessErr }, { data: bookKeyRows }] = await Promise.all([
    supabase
      .from('chat_sessions')
      .select('id, title, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(20),
    supabase.from('books').select('id, legacy_code'),
  ])

  const bookUuidToKey = new Map<string, string>()
  for (const b of bookKeyRows ?? []) {
    if (b.legacy_code) bookUuidToKey.set(b.id, b.legacy_code)
  }

  if (sessErr) throw new Error(sessErr.message)
  if (!sessionRows || sessionRows.length === 0) return []

  const sessionIds = sessionRows.map((s) => s.id)
  const { data: msgRows, error: msgErr } = await supabase
    .from('chat_messages')
    .select('id, session_id, role, content, referenced_book_ids, created_at')
    .in('session_id', sessionIds)
    .order('created_at', { ascending: true })

  if (msgErr) throw new Error(msgErr.message)

  const messagesBySession = new Map<string, AssistantMessage[]>()
  for (const row of msgRows ?? []) {
    const list = messagesBySession.get(row.session_id) ?? []
    const bookKeys = (row.referenced_book_ids ?? []).map((uuid) => bookUuidToKey.get(uuid) ?? uuid)
    list.push({
      id: row.id,
      role: row.role,
      content: row.content,
      timestamp: new Date(row.created_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      recommendedBookIds: bookKeys,
      suggestedRouteBookId: bookKeys[0],
      modelUsed: row.role === 'assistant' ? 'gemini-3.5-flash-lite' : undefined,
      groundingSource: row.role === 'assistant' ? 'gemini-db-grounded' : undefined,
      isDemoNotice: false,
    })
    messagesBySession.set(row.session_id, list)
  }

  return sessionRows.map((s) => ({
    id: s.id,
    title: s.title,
    updatedAt: s.updated_at,
    isPersisted: true,
    messages: messagesBySession.get(s.id) ?? [],
  }))
}

export async function createPersistedChatSession(
  userId: string,
  title = 'New Library Session',
): Promise<PersistedChatThread> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('chat_sessions')
    .insert({ user_id: userId, title: title.slice(0, 80) })
    .select('id, title, updated_at')
    .single()
  if (error || !data) throw new Error(error?.message ?? 'Unable to create chat session.')
  return {
    id: data.id,
    title: data.title,
    updatedAt: data.updated_at,
    isPersisted: true,
    messages: [],
  }
}

export async function deletePersistedChatSession(sessionId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('chat_sessions').delete().eq('id', sessionId)
  if (error) throw new Error(error.message)
}

export async function clearPersistedSessionMessages(sessionId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('chat_messages').delete().eq('session_id', sessionId)
  if (error) throw new Error(error.message)
  await supabase.from('chat_sessions').update({ title: 'New Library Session' }).eq('id', sessionId)
}
