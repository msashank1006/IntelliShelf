import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  BookmarkPlus,
  Bot,
  Check,
  Compass,
  Copy,
  Eye,
  Heart,
  LogIn,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Container, PageHeader } from '@/components/layout'
import { Badge, BookCover, Button, Card } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { generateLocalAssistantReply } from '@/features/assistant/localAssistant'
import { SafeMarkdown } from '@/features/assistant/SafeMarkdown'
import { getBookAvailability } from '@/features/books/catalogUtils'
import {
  clearPersistedSessionMessages,
  createAssistantService,
  createPersistedChatSession,
  deletePersistedChatSession,
  fetchUserChatSessions,
} from '@/services/supabase'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { AssistantMessage } from '@/types/library'

const SUGGESTED_QUESTIONS = [
  'Where is Operating System Concepts?',
  'Suggest beginner-friendly Java books.',
  'Which books should I read for GATE CSE?',
  'Show available database books.',
  'What books have I borrowed?',
  'What are the library borrowing rules?',
  'Java beginner books suggest cheyyi',
] as const

interface ConversationThread {
  id: string
  title: string
  isPersisted: boolean
  messages: AssistantMessage[]
}

const MAX_PROMPT_LENGTH = 600

let msgSeq = 0
function nextId(prefix: string): string {
  msgSeq += 1
  return `${prefix}-${Date.now()}-${msgSeq}`
}

/**
 * Page 5 — Database-Grounded Conversational AI Librarian (/assistant).
 * Connects authenticated students/librarians to the Gemini 3.5 Flash-Lite Edge Function
 * with validated tool calling, deterministic private RLS lookup, and PostgreSQL persistence.
 */
export function AssistantPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const favorites = useLibraryStore((state) => state.favorites)
  const toggleFavorite = useLibraryStore((state) => state.toggleFavorite)
  const createReservation = useLibraryStore((state) => state.createReservation)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const pushToast = useToastStore((state) => state.push)

  const authUser = useAuthStore((state) => state.user)
  const authUserId = authUser?.id
  const supabaseReady = isSupabaseConfigured()
  const isAuthenticated = Boolean(supabaseReady && authUser)
  const hydratedUserRef = useRef<string | null>(null)

  const [threads, setThreads] = useState<ConversationThread[]>(() => {
    const initialQuery = searchParams.get('q')?.trim()
    if (!initialQuery) {
      return [
        {
          id: 'thread-init-0',
          title: 'New Library Session',
          isPersisted: false,
          messages: [],
        },
      ]
    }
    if (!supabaseReady || !authUser) {
      const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      const userMsg: AssistantMessage = {
        id: 'usr-init',
        role: 'user',
        content: initialQuery,
        timestamp,
      }
      const reply = generateLocalAssistantReply(initialQuery, { books, copies, layout })
      return [
        {
          id: 'thread-init-0',
          title: initialQuery.slice(0, 32),
          isPersisted: false,
          messages: [userMsg, { ...reply, modelUsed: 'local-catalog-fallback' }],
        },
      ]
    }
    return [
      {
        id: 'thread-init-0',
        title: 'New Library Session',
        isPersisted: false,
        messages: [],
      },
    ]
  })
  const [activeThreadId, setActiveThreadId] = useState('thread-init-0')
  const [loadingSessions, setLoadingSessions] = useState(false)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0]
  const assistantService = createAssistantService({ books, copies, layout })

  // Hydrate persisted PostgreSQL chat history once per authenticated user session
  useEffect(() => {
    if (!isAuthenticated || !authUserId) {
      hydratedUserRef.current = null
      return
    }
    if (hydratedUserRef.current === authUserId) return
    hydratedUserRef.current = authUserId

    let cancelled = false
    void Promise.resolve()
      .then(() => {
        if (!cancelled) setLoadingSessions(true)
        return fetchUserChatSessions(authUserId)
      })
      .then((persistedThreads) => {
        if (cancelled) return
        if (persistedThreads.length > 0) {
          setThreads((prev) => {
            // Preserve any unsaved local messages user just started typing
            const unsavedActive = prev.filter((t) => !t.isPersisted && t.messages.length > 0)
            return unsavedActive.length > 0
              ? [...unsavedActive, ...persistedThreads]
              : persistedThreads
          })
          setActiveThreadId((prevId) =>
            prevId === 'thread-init-0' && persistedThreads[0] ? persistedThreads[0].id : prevId,
          )
        } else {
          setThreads([
            {
              id: 'thread-init-0',
              title: 'New Library Session',
              isPersisted: false,
              messages: [],
            },
          ])
          setActiveThreadId('thread-init-0')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Unable to load saved chat history right now.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSessions(false)
      })

    return () => {
      cancelled = true
    }
  }, [isAuthenticated, authUserId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [activeThread.messages.length, isLoading])

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) {
      setErrorMsg('Please enter a library question before sending.')
      return
    }
    if (trimmed.length > MAX_PROMPT_LENGTH) {
      setErrorMsg(`Questions must be ${MAX_PROMPT_LENGTH} characters or fewer.`)
      return
    }
    setErrorMsg(null)
    setLastFailedPrompt(null)

    const initialThreadId = activeThread.id
    const priorMessages = activeThread.messages
    const recentBookIds = Array.from(
      new Set(
        priorMessages
          .slice(-4)
          .flatMap((m) => m.recommendedBookIds ?? [])
          .filter(Boolean),
      ),
    ).slice(-6)

    const userMsg: AssistantMessage = {
      id: nextId('usr'),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    // Optimistically display user message immediately before any network calls
    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === initialThreadId
          ? {
              ...thread,
              title: thread.messages.length === 0 ? trimmed.slice(0, 42) : thread.title,
              messages: [...thread.messages, userMsg],
            }
          : thread,
      ),
    )
    setInput('')
    setIsLoading(true)

    let targetThreadId = initialThreadId
    let targetIsPersisted = activeThread.isPersisted

    // Lazily provision a PostgreSQL chat_session for authenticated users on first turn
    if (isAuthenticated && authUser && !targetIsPersisted) {
      try {
        const created = await createPersistedChatSession(authUser.id, trimmed.slice(0, 48))
        targetThreadId = created.id
        targetIsPersisted = true
        setThreads((prev) =>
          prev.map((t) =>
            t.id === initialThreadId
              ? { ...t, id: created.id, title: created.title, isPersisted: true }
              : t,
          ),
        )
        setActiveThreadId((curr) => (curr === initialThreadId ? created.id : curr))
      } catch {
        // Proceed in ephemeral session without blocking response
      }
    }

    try {
      const reply = await assistantService.sendMessage(trimmed, priorMessages, {
        sessionId: targetIsPersisted ? targetThreadId : undefined,
        recentBookIds,
        persist: targetIsPersisted,
      })

      setThreads((prev) =>
        prev.map((thread) =>
          thread.id === targetThreadId
            ? { ...thread, messages: [...thread.messages, reply] }
            : thread,
        ),
      )
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Library Assistant.')
      setLastFailedPrompt(trimmed)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void sendPrompt(input)
  }

  const handleNewConversation = () => {
    setErrorMsg(null)
    setLastFailedPrompt(null)
    const nextThreadId = nextId('thread-local')
    setThreads((prev) => [
      { id: nextThreadId, title: 'New Library Session', isPersisted: false, messages: [] },
      ...prev,
    ])
    setActiveThreadId(nextThreadId)
  }

  const handleClearConversation = async () => {
    setErrorMsg(null)
    setLastFailedPrompt(null)
    if (isAuthenticated && activeThread.isPersisted) {
      try {
        await clearPersistedSessionMessages(activeThread.id)
      } catch (err) {
        pushToast({
          title: 'Failed to clear saved messages',
          description: err instanceof Error ? err.message : 'Database error.',
          tone: 'error',
        })
        return
      }
    }
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id ? { ...t, title: 'New Library Session', messages: [] } : t,
      ),
    )
  }

  const handleDeleteThread = async (thread: ConversationThread) => {
    if (thread.isPersisted && isAuthenticated) {
      try {
        await deletePersistedChatSession(thread.id)
      } catch (err) {
        pushToast({
          title: 'Unable to delete chat session',
          description: err instanceof Error ? err.message : 'Please try again.',
          tone: 'error',
        })
        return
      }
    }
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== thread.id)
      if (remaining.length === 0) {
        const fallback: ConversationThread = {
          id: nextId('thread-local'),
          title: 'New Library Session',
          isPersisted: false,
          messages: [],
        }
        setActiveThreadId(fallback.id)
        return [fallback]
      }
      if (activeThread.id === thread.id) {
        setActiveThreadId(remaining[0].id)
      }
      return remaining
    })
  }

  const handleCopyMessage = async (msg: AssistantMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content)
      setCopiedId(msg.id)
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1800)
    } catch {
      pushToast({
        title: 'Clipboard unavailable',
        description: 'Copy text directly from the message bubble.',
        tone: 'info',
      })
    }
  }

  const handleReserveFromCard = (bookId: string, title: string) => {
    if (supabaseReady && !isAuthenticated) {
      pushToast({
        title: 'Sign in required to reserve',
        description: `Sign in with a student account to reserve "${title}".`,
        tone: 'info',
      })
      navigate('/login?redirect=/assistant')
      return
    }
    const res = createReservation(bookId)
    pushToast({
      title: res.ok ? 'Reservation submitted' : 'Reservation unavailable',
      description: res.message,
      tone: res.ok ? 'success' : 'error',
    })
  }

  return (
    <Container size="xl" className="space-y-6">
      <PageHeader
        badge={
          isAuthenticated
            ? 'Gemini 3.5 Flash-Lite · Live Catalog Grounded'
            : supabaseReady
              ? 'Public Catalog Preview · Sign In for Gemini AI'
              : 'Local Demonstration Assistant'
        }
        badgeVariant={isAuthenticated ? 'teal' : 'cyan'}
        title="Library Assistant"
        description={
          isAuthenticated
            ? 'Authenticated AI librarian powered by Gemini and verified PostgreSQL retrieval tools across 102 catalog books, live copy availability, rack/shelf maps, and English/Telugu-English assistance.'
            : 'Grounded catalog lookup with exact shelf locations. Sign in to unlock live Gemini AI conversational reasoning, multilingual answers, and persistent chat history.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {supabaseReady && !isAuthenticated ? (
              <Link to="/login?redirect=/assistant">
                <Button variant="primary" size="sm">
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Sign In for Gemini AI</span>
                </Button>
              </Link>
            ) : null}
            <Button variant="outline" size="sm" onClick={handleNewConversation}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Conversation</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void handleClearConversation()}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Conversation History & Prompts Sidebar */}
        <aside className="space-y-4 lg:col-span-3">
          <Card className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[var(--is-text)]">
                Conversation History
              </h2>
              {loadingSessions ? (
                <span className="text-[11px] text-[var(--is-text-muted)]">Syncing...</span>
              ) : null}
            </div>
            <div className="space-y-1.5">
              {threads.map((thread) => (
                <div key={thread.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveThreadId(thread.id)}
                    className={`flex min-w-0 flex-1 cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                      thread.id === activeThread.id
                        ? 'bg-brand-blue/10 text-brand-blue dark:bg-brand-cyan/15 dark:text-brand-cyan'
                        : 'text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]'
                    }`}
                  >
                    <span className="truncate">{thread.title}</span>
                    <span className="ml-2 shrink-0 text-[10px] opacity-70">
                      {thread.messages.length}
                    </span>
                  </button>
                  {threads.length > 1 || thread.isPersisted ? (
                    <button
                      type="button"
                      onClick={() => void handleDeleteThread(thread)}
                      aria-label={`Delete conversation ${thread.title}`}
                      className="cursor-pointer rounded-lg p-1.5 text-[var(--is-text-muted)] opacity-70 transition-opacity hover:bg-[var(--is-surface-muted)] hover:text-brand-error group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3 p-4">
            <h2 className="font-display text-sm font-semibold text-[var(--is-text)]">
              Suggested Questions
            </h2>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void sendPrompt(q)}
                  className="cursor-pointer rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-2 text-left text-xs text-[var(--is-text-secondary)] transition-colors hover:border-brand-blue hover:text-[var(--is-text)] disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>
          </Card>
        </aside>

        {/* Main Chat Area */}
        <Card className="flex min-h-[560px] flex-col justify-between overflow-hidden p-0 lg:col-span-9">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {activeThread.messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-navy text-brand-cyan">
                  <Bot className="h-6 w-6" aria-hidden="true" />
                </div>
                <Badge variant={isAuthenticated ? 'teal' : 'neutral'}>
                  {isAuthenticated
                    ? 'Gemini 3.5 Flash-Lite · Free Tier · Database Grounded'
                    : 'Local Catalog Mode · Sign In for Gemini AI'}
                </Badge>
                <h2 className="mt-3 font-display text-xl font-bold text-[var(--is-text)]">
                  Ask IntelliShelf About Books, Subjects, Racks, or Borrowing
                </h2>
                <p className="mt-1.5 max-w-lg text-sm text-[var(--is-text-muted)]">
                  Supports English, Telugu (తెలుగు), and Telugu-English questions. Every book card
                  displays verified catalog inventory and direct 3D shelf navigation.
                </p>
              </div>
            ) : (
              activeThread.messages.map((msg, msgIdx) => {
                const isUser = msg.role === 'user'
                const matchedBooks = (msg.recommendedBookIds ?? [])
                  .map((id) => books.find((b) => b.id === id))
                  .filter((b): b is NonNullable<typeof b> => Boolean(b))
                const isLastAssistant =
                  !isUser && msgIdx === activeThread.messages.length - 1 && !isLoading
                const priorUserMsg = isLastAssistant
                  ? [...activeThread.messages.slice(0, msgIdx)]
                      .reverse()
                      .find((m) => m.role === 'user')
                  : undefined

                return (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser ? (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-navy text-brand-cyan">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : null}

                    <div
                      className={`max-w-2xl space-y-3 rounded-2xl px-4 py-3 text-sm ${
                        isUser
                          ? 'bg-[#182B49] text-[#F0EDE5] dark:bg-[#14B8A6] dark:text-[#0B1424]'
                          : 'border border-[var(--is-border)] bg-[var(--is-surface-muted)] text-[var(--is-text)]'
                      }`}
                    >
                      {isUser ? (
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <SafeMarkdown content={msg.content} />
                      )}

                      {matchedBooks.length > 0 ? (
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {matchedBooks.map((book) => {
                            const avail = getBookAvailability(book.id, copies, layout)
                            const floor = avail.primaryRack
                              ? layout.floors.find((f) => f.id === avail.primaryRack?.floorId)
                              : null
                            const isFav = favorites.includes(book.id)
                            const reason = msg.bookReasons?.[book.id]

                            return (
                              <div
                                key={book.id}
                                className="flex gap-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] p-3"
                              >
                                <BookCover
                                  title={book.title}
                                  author={book.author}
                                  subject={book.subject}
                                  coverUrl={book.coverUrl}
                                  motif={book.coverMotif}
                                  accent={book.coverAccent}
                                  secondary={book.coverSecondary}
                                  size="xs"
                                />
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <p className="line-clamp-1 font-display text-xs font-semibold text-[var(--is-text)]">
                                      {book.title}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => toggleFavorite(book.id)}
                                      aria-label={
                                        isFav
                                          ? `Remove ${book.title} from favorites`
                                          : `Add ${book.title} to favorites`
                                      }
                                      className={`shrink-0 cursor-pointer rounded p-0.5 transition-colors ${
                                        isFav
                                          ? 'text-rose-500'
                                          : 'text-[var(--is-text-muted)] hover:text-rose-500'
                                      }`}
                                    >
                                      <Heart
                                        className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`}
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </div>
                                  <p className="truncate text-[11px] text-[var(--is-text-secondary)]">
                                    {book.author} · {book.category}
                                  </p>
                                  <p className="truncate text-[11px] text-[var(--is-text-muted)]">
                                    {avail.availableCopies > 0
                                      ? `${avail.availableCopies} available`
                                      : '0 available'}{' '}
                                    ·{' '}
                                    {avail.primaryRack
                                      ? `${floor?.shortName ?? 'Ground'} Rack ${avail.primaryRack.code} · Shelf ${avail.primaryCopy?.shelfNumber ?? 1}`
                                      : 'Unassigned'}
                                  </p>
                                  {reason ? (
                                    <p className="line-clamp-1 text-[10px] font-medium text-brand-teal dark:text-brand-cyan">
                                      {reason}
                                    </p>
                                  ) : null}
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    <Link to={`/books/${book.id}`}>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 px-2 text-[11px]"
                                      >
                                        <Eye className="h-3 w-3" aria-hidden="true" />
                                        <span>View Book</span>
                                      </Button>
                                    </Link>
                                    {avail.availableCopies > 0 ? (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 px-2 text-[11px]"
                                        onClick={() => handleReserveFromCard(book.id, book.title)}
                                      >
                                        <BookmarkPlus className="h-3 w-3" aria-hidden="true" />
                                        <span>Reserve</span>
                                      </Button>
                                    ) : null}
                                    {avail.primaryRack ? (
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        className="h-6 px-2 text-[11px]"
                                        onClick={() => {
                                          setNavigationTarget(
                                            book.id,
                                            avail.primaryCopy?.id ?? null,
                                          )
                                          navigate(`/navigate?bookId=${book.id}`)
                                        }}
                                      >
                                        <Compass className="h-3 w-3" aria-hidden="true" />
                                        <span>Navigate</span>
                                      </Button>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : null}

                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 text-[10px] ${
                          isUser
                            ? 'text-[#F0EDE5]/80 dark:text-[#0B1424]/75'
                            : 'text-[var(--is-text-muted)]'
                        }`}
                      >
                        <span>
                          {msg.timestamp}
                          {!isUser && msg.modelUsed
                            ? ` · ${
                                msg.groundingSource === 'supabase-account-rls'
                                  ? 'Verified Supabase RLS Account Lookup'
                                  : msg.isDemoNotice
                                    ? 'Local Catalog Fallback'
                                    : `${msg.modelUsed} · Catalog Grounded`
                              }`
                            : !isUser && msg.isDemoNotice
                              ? ' · Local Catalog Fallback'
                              : ''}
                        </span>
                        {!isUser ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleCopyMessage(msg)}
                              aria-label="Copy response"
                              className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 hover:bg-black/5 dark:hover:bg-white/10"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-brand-teal" aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                            {isLastAssistant && priorUserMsg ? (
                              <button
                                type="button"
                                onClick={() => void sendPrompt(priorUserMsg.content)}
                                aria-label="Retry response"
                                className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 hover:bg-black/5 dark:hover:bg-white/10"
                              >
                                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                <span>Retry</span>
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {isUser ? (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#182B49]/12 text-[#182B49] dark:bg-[#14B8A6]/20 dark:text-[#2DD4BF]">
                        <UserRound className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : null}
                  </div>
                )
              })
            )}

            {isLoading ? (
              <div className="flex items-center gap-2 text-xs text-[var(--is-text-muted)]">
                <Bot className="h-4 w-4 animate-pulse text-brand-teal" aria-hidden="true" />
                <span>
                  {isAuthenticated
                    ? 'Querying IntelliShelf database & Gemini 3.5 Flash-Lite...'
                    : 'Searching local demonstration catalog...'}
                </span>
              </div>
            ) : null}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[var(--is-border)] bg-[var(--is-surface)] p-4"
          >
            {errorMsg ? (
              <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-brand-error/30 bg-brand-error/10 px-3 py-2 text-xs text-brand-error">
                <span>{errorMsg}</span>
                {lastFailedPrompt ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[11px]"
                    onClick={() => void sendPrompt(lastFailedPrompt)}
                  >
                    Retry
                  </Button>
                ) : null}
              </div>
            ) : null}
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={MAX_PROMPT_LENGTH}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about books, subjects, availability, shelves, loans, or Telugu-English queries..."
                aria-label="Assistant message input"
                className="h-11 flex-1 rounded-xl border border-[var(--is-border)] bg-[var(--is-bg)] px-4 text-sm text-[var(--is-text)] placeholder:text-[var(--is-text-muted)] focus:border-[#14B8A6] focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)]"
              />
              <Button type="submit" variant="primary" size="lg" disabled={isLoading}>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send</span>
              </Button>
            </div>
            <p className="mt-1.5 text-right text-[10px] text-[var(--is-text-muted)]">
              {input.length}/{MAX_PROMPT_LENGTH} characters
            </p>
          </form>
        </Card>
      </div>
    </Container>
  )
}
