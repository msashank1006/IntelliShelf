import { isSupabaseConfigured } from '@/config/env'
import { generateLocalAssistantReply } from '@/features/assistant/localAssistant'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { AssistantServiceContract } from '@/services/contracts'
import type { AssistantMessage, Book, BookCopy, LibraryLayout } from '@/types/library'

interface EdgeAssistantResponse {
  status?: 'ok' | 'gemini-not-configured'
  reply?: string
  message?: string
  referencedBookIds?: string[]
  error?: string
}

/**
 * Production-ready Assistant service bridging the Supabase Edge Function (`ai-assistant`)
 * with transparent catalog-grounded local demonstration mode when Gemini secrets are unset.
 */
export function createAssistantService(context: {
  books: Book[]
  copies: BookCopy[]
  layout: LibraryLayout
}): AssistantServiceContract {
  const supabase = getSupabaseClient()
  const mode: AssistantServiceContract['mode'] =
    isSupabaseConfigured() && supabase ? 'gemini-proxy' : 'local-demo'

  return {
    mode,
    async sendMessage(prompt: string, _history: AssistantMessage[]): Promise<AssistantMessage> {
      void _history
      if (!isSupabaseConfigured() || !supabase) {
        return generateLocalAssistantReply(prompt, context)
      }

      const { data, error } = await supabase.functions.invoke<EdgeAssistantResponse>(
        'ai-assistant',
        {
          body: { message: prompt },
        },
      )

      // Edge Function returns explicit 503 ('gemini-not-configured') until GEMINI_API_KEY secret is set
      if (error || data?.status === 'gemini-not-configured' || !data?.reply) {
        const localReply = generateLocalAssistantReply(prompt, context)
        return {
          ...localReply,
          isDemoNotice: true,
          content: `${localReply.content}\n\n[Server note: GEMINI_API_KEY secret is not configured on Supabase Edge Functions yet; response grounded from local catalog rules.]`,
        }
      }

      return {
        id: `ast-edge-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toISOString(),
        recommendedBookIds: data.referencedBookIds ?? [],
        suggestedRouteBookId: data.referencedBookIds?.[0],
        isDemoNotice: false,
      }
    },
  }
}
