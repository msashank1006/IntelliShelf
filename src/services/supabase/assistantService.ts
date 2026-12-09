import { isSupabaseConfigured } from '@/config/env'
import { generateLocalAssistantReply } from '@/features/assistant/localAssistant'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { AssistantSendOptions, AssistantServiceContract } from '@/services/contracts'
import type { AssistantMessage, Book, BookCopy, LibraryLayout } from '@/types/library'

interface EdgeAssistantResponse {
  status?: 'ok' | 'gemini-not-configured' | 'rate-limited' | 'upstream-error'
  reply?: string
  message?: string
  modelUsed?: string
  groundingSource?: 'gemini-db-grounded' | 'supabase-account-rls'
  referencedBookIds?: string[]
  bookReasons?: Record<string, string>
  sessionId?: string | null
  rateLimitRemaining?: number | null
  retryAfterSeconds?: number
  error?: string
}

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

/**
 * Assistant service bridging the deployed Supabase Edge Function (`ai-assistant`)
 * with transparent local catalog fallback ONLY when unauthenticated or explicitly disconnected.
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
    async sendMessage(
      prompt: string,
      history: AssistantMessage[],
      options?: AssistantSendOptions,
    ): Promise<AssistantMessage> {
      if (!isSupabaseConfigured() || !supabase) {
        return {
          ...generateLocalAssistantReply(prompt, context),
          modelUsed: 'local-catalog-fallback',
          groundingSource: 'local-catalog-fallback',
          isDemoNotice: true,
        }
      }

      const {
        data: { session },
      } = await supabase.auth.getSession()

      // Edge Function enforces authenticated JWT verification: keep unauthenticated public preview honest
      if (!session?.access_token) {
        const localReply = generateLocalAssistantReply(prompt, context)
        return {
          ...localReply,
          modelUsed: 'local-catalog-fallback',
          groundingSource: 'local-catalog-fallback',
          isDemoNotice: true,
          content: `${localReply.content}\n\n_Sign in with your student or staff account to unlock Gemini 3.5 Flash-Lite conversational recommendations and saved chat history._`,
        }
      }

      const recentBookIds =
        options?.recentBookIds && options.recentBookIds.length > 0
          ? options.recentBookIds.slice(-6)
          : Array.from(
              new Set(
                history
                  .slice(-4)
                  .flatMap((m) => m.recommendedBookIds ?? [])
                  .filter(Boolean),
              ),
            ).slice(-6)

      const { data, error } = await supabase.functions.invoke<EdgeAssistantResponse>(
        'ai-assistant',
        {
          body: {
            action: 'chat',
            message: prompt,
            sessionId: options?.sessionId,
            persist: options?.persist ?? Boolean(options?.sessionId),
            recentBookIds,
            history: history.slice(-6).map((m) => ({
              role: m.role,
              content: m.content.slice(0, 350),
            })),
          },
        },
      )

      if (error || !data || data.status !== 'ok' || !data.reply) {
        // Parse edge error response body if available on FunctionsHttpError
        let serverStatus = data?.status
        let serverError = data?.error
        let retryAfter = data?.retryAfterSeconds

        const errContext = (error as { context?: Response } | null)?.context
        if (errContext && typeof errContext.json === 'function') {
          try {
            const parsed = (await errContext.json()) as EdgeAssistantResponse
            serverStatus = parsed.status ?? serverStatus
            serverError = parsed.error ?? serverError
            retryAfter = parsed.retryAfterSeconds ?? retryAfter
          } catch {
            // ignore non-JSON body
          }
        }

        if (serverStatus === 'rate-limited') {
          throw new Error(
            serverError ??
              `AI request rate limit reached. Please wait ${retryAfter ?? 30}s before retrying.`,
          )
        }

        if (errContext?.status === 401) {
          throw new Error('Your session expired. Please sign in again to continue using Gemini AI.')
        }

        const localReply = generateLocalAssistantReply(prompt, context)
        return {
          ...localReply,
          modelUsed: 'local-catalog-fallback',
          groundingSource: 'local-catalog-fallback',
          isDemoNotice: true,
          errorCode: serverStatus ?? 'upstream-unavailable',
          content: `${localReply.content}\n\n_Fallback notice: ${serverError ?? 'Gemini service temporarily unavailable; showing verified catalog rule lookup instead.'}_`,
        }
      }

      return {
        id: `ast-edge-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: formatTime(),
        recommendedBookIds: data.referencedBookIds ?? [],
        suggestedRouteBookId: data.referencedBookIds?.[0],
        bookReasons: data.bookReasons ?? {},
        modelUsed: data.modelUsed ?? 'gemini-3.5-flash-lite',
        groundingSource: data.groundingSource ?? 'gemini-db-grounded',
        isDemoNotice: false,
      }
    },
  }
}
