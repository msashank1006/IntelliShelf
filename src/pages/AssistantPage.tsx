import { useState, type FormEvent } from 'react'
import { Bot, Compass, Eye, Plus, Send, Sparkles, Trash2, UserRound } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Container, PageHeader } from '@/components/layout'
import { Badge, BookCover, Button, Card } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { generateLocalAssistantReply } from '@/features/assistant/localAssistant'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { createAssistantService } from '@/services/supabase/assistantService'
import { useLibraryStore } from '@/stores/useLibraryStore'
import type { AssistantMessage } from '@/types/library'

const SUGGESTED_QUESTIONS = [
  'Where is Operating System Concepts?',
  'Find beginner-friendly Java books.',
  'Show available database books.',
  'Recommend books for data structures.',
  'How can I find Rack C3?',
  'Suggest alternatives to an unavailable book.',
  'Which books are available on the first floor?',
] as const

interface ConversationThread {
  id: string
  title: string
  messages: AssistantMessage[]
}

let msgSeq = 0
function nextId(prefix: string): string {
  msgSeq += 1
  return `${prefix}-${msgSeq}`
}

/**
 * Page 5 — Conversational Library Assistant grounded in the local demonstration catalog.
 */
export function AssistantPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)

  const [threads, setThreads] = useState<ConversationThread[]>(() => {
    const initialQuery = searchParams.get('q')?.trim()
    if (!initialQuery) {
      return [{ id: 'thread-1', title: 'New Library Session', messages: [] }]
    }
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const userMsg: AssistantMessage = {
      id: `usr-init`,
      role: 'user',
      content: initialQuery,
      timestamp,
    }
    const reply = generateLocalAssistantReply(initialQuery, { books, copies, layout })
    return [
      {
        id: 'thread-1',
        title: initialQuery.slice(0, 32),
        messages: [userMsg, reply],
      },
    ]
  })
  const [activeThreadId, setActiveThreadId] = useState('thread-1')
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0]
  const assistantService = createAssistantService({ books, copies, layout })

  const sendPrompt = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) {
      setErrorMsg('Please enter a library question before sending.')
      return
    }
    setErrorMsg(null)
    const userMsg: AssistantMessage = {
      id: nextId('usr'),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setThreads((prev) =>
      prev.map((thread) =>
        thread.id === activeThread.id
          ? {
              ...thread,
              title: thread.messages.length === 0 ? trimmed.slice(0, 32) : thread.title,
              messages: [...thread.messages, userMsg],
            }
          : thread,
      ),
    )
    setInput('')
    setIsLoading(true)

    void assistantService
      .sendMessage(trimmed, activeThread.messages)
      .then((reply) => {
        setThreads((prev) =>
          prev.map((thread) =>
            thread.id === activeThread.id
              ? { ...thread, messages: [...thread.messages, reply] }
              : thread,
          ),
        )
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Library Assistant.')
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    sendPrompt(input)
  }

  const handleNewConversation = () => {
    const nextThreadId = nextId('thread')
    setThreads((prev) => [
      { id: nextThreadId, title: 'New Library Session', messages: [] },
      ...prev,
    ])
    setActiveThreadId(nextThreadId)
    setErrorMsg(null)
  }

  const handleClearConversation = () => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id ? { ...t, title: 'New Library Session', messages: [] } : t,
      ),
    )
    setErrorMsg(null)
  }

  return (
    <Container size="xl" className="space-y-6">
      <PageHeader
        badge={
          isSupabaseConfigured()
            ? 'Assistant Edge Interface (Catalog Grounded)'
            : 'Local Demonstration Assistant'
        }
        badgeVariant="cyan"
        title="Library Assistant"
        description="Retrieves book locations, availability, and subject suggestions directly from the local demonstration catalog. Gemini API integration will connect through a secure server endpoint later."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleNewConversation}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Conversation</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleClearConversation}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Conversation History Sidebar */}
        <aside className="space-y-4 lg:col-span-3">
          <Card className="space-y-3 p-4">
            <h2 className="font-display text-sm font-semibold text-[var(--is-text)]">
              Conversation History
            </h2>
            <div className="space-y-1.5">
              {threads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setActiveThreadId(thread.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                    thread.id === activeThread.id
                      ? 'bg-brand-blue/10 text-brand-blue dark:bg-brand-cyan/15 dark:text-brand-cyan'
                      : 'text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]'
                  }`}
                >
                  <span className="truncate">{thread.title}</span>
                  <span className="ml-2 text-[10px] opacity-70">{thread.messages.length}</span>
                </button>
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
                  onClick={() => sendPrompt(q)}
                  className="cursor-pointer rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-2 text-left text-xs text-[var(--is-text-secondary)] transition-colors hover:border-brand-blue hover:text-[var(--is-text)]"
                >
                  {q}
                </button>
              ))}
            </div>
          </Card>
        </aside>

        {/* Main Chat Area */}
        <Card className="flex min-h-[540px] flex-col justify-between p-0 overflow-hidden lg:col-span-9">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {activeThread.messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-navy text-brand-cyan">
                  <Bot className="h-6 w-6" aria-hidden="true" />
                </div>
                <Badge variant="neutral">Local Catalog Mode · No Gemini API Connected Yet</Badge>
                <h2 className="mt-3 font-display text-xl font-bold text-[var(--is-text)]">
                  Ask IntelliShelf About Books, Floors, or Racks
                </h2>
                <p className="mt-1.5 max-w-lg text-sm text-[var(--is-text-muted)]">
                  Every reply cites verified demonstration catalog entries, copy counts, and
                  assigned shelf locations.
                </p>
              </div>
            ) : (
              activeThread.messages.map((msg) => {
                const isUser = msg.role === 'user'
                const matchedBooks = (msg.recommendedBookIds ?? [])
                  .map((id) => books.find((b) => b.id === id))
                  .filter((b): b is NonNullable<typeof b> => Boolean(b))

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
                          ? 'bg-brand-blue text-white'
                          : 'border border-[var(--is-border)] bg-[var(--is-surface-muted)] text-[var(--is-text)]'
                      }`}
                    >
                      <p className="leading-relaxed">{msg.content}</p>

                      {matchedBooks.length > 0 ? (
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {matchedBooks.map((book) => {
                            const avail = getBookAvailability(book.id, copies, layout)
                            const floor = avail.primaryRack
                              ? layout.floors.find((f) => f.id === avail.primaryRack?.floorId)
                              : null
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
                                  <p className="line-clamp-1 font-display text-xs font-semibold text-[var(--is-text)]">
                                    {book.title}
                                  </p>
                                  <p className="truncate text-[11px] text-[var(--is-text-muted)]">
                                    {avail.availableCopies} available ·{' '}
                                    {avail.primaryRack
                                      ? `${floor?.shortName ?? ''} Rack ${avail.primaryRack.code} · Shelf ${avail.primaryCopy?.shelfNumber ?? 1}`
                                      : 'Unassigned'}
                                  </p>
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    <Link to={`/books/${book.id}`}>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 px-2 text-[11px]"
                                      >
                                        <Eye className="h-3 w-3" aria-hidden="true" />
                                        <span>Details</span>
                                      </Button>
                                    </Link>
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

                      <p
                        className={`text-[10px] ${
                          isUser ? 'text-blue-100' : 'text-[var(--is-text-muted)]'
                        }`}
                      >
                        {msg.timestamp}
                        {msg.isDemoNotice ? ' · Local catalog lookup' : ''}
                      </p>
                    </div>

                    {isUser ? (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-blue/15 text-brand-blue">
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
                <span>Searching demonstration catalog...</span>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-[var(--is-border)] bg-[var(--is-surface)] p-4"
          >
            {errorMsg ? <p className="mb-2 text-xs text-brand-error">{errorMsg}</p> : null}
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about book locations, subjects, racks, or alternatives..."
                aria-label="Assistant message input"
                className="h-11 flex-1 rounded-xl border border-[var(--is-border)] bg-[var(--is-bg)] px-4 text-sm text-[var(--is-text)] placeholder:text-[var(--is-text-muted)] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)]"
              />
              <Button type="submit" variant="primary" size="lg" disabled={isLoading}>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send</span>
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </Container>
  )
}
