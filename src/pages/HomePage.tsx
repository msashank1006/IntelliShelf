import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BookOpen,
  Bot,
  ChevronDown,
  Compass,
  Cpu,
  Layers,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useNavigate } from 'react-router-dom'
import { Container } from '@/components/layout'
import { Badge, Button, Card, ErrorBoundary, Skeleton } from '@/components/ui'
import { env, isSupabaseConfigured } from '@/config/env'
import { ALL_SUBJECTS } from '@/data/books'
import { BookCard } from '@/features/books/BookCard'
import { FloorMiniMap } from '@/features/books/FloorMiniMap'
import { filterAndSortBooks } from '@/features/books/catalogUtils'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { cn } from '@/utils/cn'

const LazyHero3DPreview = lazy(() =>
  import('@/features/library-3d/Hero3DPreview').then((m) => ({ default: m.Hero3DPreview })),
)

function hasWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Smart Discovery',
    description:
      'Search across titles, authors, subjects, and topics with live demonstration availability and rack assignments.',
    icon: Search,
  },
  {
    step: '02',
    title: 'A* 3D Indoor Route',
    description:
      'Calculate an obstacle-free shortest or accessible path across floors, stairs, and elevators right to the shelf.',
    icon: Compass,
  },
  {
    step: '03',
    title: 'QR Shelf Confirmation',
    description:
      'Scan location checkpoints or book copy QR labels to confirm your position and verify the exact physical copy.',
    icon: QrCode,
  },
] as const

const FAQS = [
  {
    q: 'Does IntelliShelf use real-time physical library GPS?',
    a: 'No. Indoor positioning uses selected starting landmarks (such as the Main Entrance or Reception) or scanned QR location checkpoints inside the library rather than GPS.',
  },
  {
    q: 'Are the catalog records and analytics live institutional data?',
    a: 'All books, physical copies, students, reservations, and assistant replies run on a realistic local demonstration dataset in this frontend phase. Service contracts are prepared for future Supabase and Gemini API integration.',
  },
  {
    q: 'How does the librarian layout editor affect student navigation?',
    a: 'Both the 3D scene and the A* pathfinding graph read the same layout store. Moving a rack, adding a checkpoint, or changing shelf counts immediately updates calculated routes.',
  },
  {
    q: 'Can I preview both Student and Librarian portals without creating an account?',
    a: 'Yes. Dedicated demonstration portal shortcuts are available in the navigation bar and on the login page.',
  },
] as const

/**
 * Page 1 — Public landing experience introducing IntelliShelf discovery, 3D navigation, QR, and AI assistant.
 */
export function HomePage() {
  const navigate = useNavigate()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const recordSearch = useLibraryStore((state) => state.recordSearch)
  const authSession = useAuthStore((state) => state.session)
  const authUser = useAuthStore((state) => state.user)
  const authRole = useAuthStore((state) => state.role)
  const supabaseReady = isSupabaseConfigured()
  const isAuthenticated = Boolean(supabaseReady && authSession && authUser)
  const showExplicitDemo = !supabaseReady && env.enableLocalDemoMode

  const [heroQuery, setHeroQuery] = useState('')
  const [previewFloorId, setPreviewFloorId] = useState('floor-1')
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const webglReady = useMemo(() => hasWebGLSupport(), [])

  const suggestions = useMemo(() => {
    const q = heroQuery.trim()
    if (q.length < 2) return []
    return filterAndSortBooks(books, copies, layout, { query: q }).slice(0, 5)
  }, [books, copies, layout, heroQuery])

  const popularBooks = useMemo(() => books.slice(0, 4), [books])
  const previewFloorRacks = useMemo(
    () => layout.racks.filter((r) => r.floorId === previewFloorId),
    [layout.racks, previewFloorId],
  )
  const highlightedRack = previewFloorRacks[0]

  const handleHeroSearch = (event: FormEvent) => {
    event.preventDefault()
    if (heroQuery.trim()) {
      recordSearch(heroQuery)
    }
    navigate(heroQuery.trim() ? `/explore?q=${encodeURIComponent(heroQuery.trim())}` : '/explore')
  }

  return (
    <div className="space-y-20 pb-16">
      {/* Hero Section — Oxford Navy & Electric Teal Ambient Backdrop */}
      <section className="oxford-ambient border-b border-[var(--is-border)] bg-[var(--is-surface)] pt-10 pb-14 sm:pt-14 sm:pb-16">
        <Container size="xl">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6 lg:col-span-6"
            >
              <Badge variant="teal">AI-Powered Smart Library & 3D Indoor Wayfinding</Badge>

              <h1 className="font-[family-name:var(--font-editorial)] text-4xl leading-[1.12] font-bold tracking-tight text-[var(--is-text)] sm:text-5xl">
                Find Smarter. Navigate Faster.{' '}
                <span className="text-[#8C651C] dark:text-[#E1B86A]">Learn Better.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[var(--is-text-muted)] sm:text-lg">
                Locate books across multi-floor shelves in seconds. Search the catalog, check
                demonstration copy availability, ask the library assistant, and follow interactive
                3D turn-by-turn routes straight to the exact rack and shelf.
              </p>

              {/* Functional Smart Book Search */}
              <form onSubmit={handleHeroSearch} className="relative max-w-xl">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--is-text-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="Search by book title, author, subject, or keyword..."
                      aria-label="Smart book search"
                      className="h-12 w-full rounded-xl border border-[var(--is-border-strong)] bg-[var(--is-bg)] pr-4 pl-10 text-sm text-[var(--is-text)] placeholder:text-[var(--is-text-muted)] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)]"
                    />
                  </div>
                  <Button type="submit" size="lg" variant="primary" className="h-12 px-6">
                    Search Catalog
                  </Button>
                </div>

                {suggestions.length > 0 ? (
                  <div
                    role="listbox"
                    aria-label="Search suggestions"
                    className="absolute z-20 mt-2 w-full rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] p-1.5 shadow-[var(--is-shadow-md)]"
                  >
                    {suggestions.map((item) => (
                      <Link
                        key={item.id}
                        to={`/books/${item.id}`}
                        className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-[var(--is-surface-muted)]"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[var(--is-text)]">{item.title}</p>
                          <p className="truncate text-xs text-[var(--is-text-muted)]">
                            {item.author} · {item.subject}
                          </p>
                        </div>
                        <ArrowRight
                          className="h-3.5 w-3.5 shrink-0 text-[var(--is-text-muted)]"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                  </div>
                ) : null}
              </form>

              <div className="flex flex-wrap items-center gap-3">
                <Link to="/explore">
                  <Button variant="secondary" size="lg">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Explore Books</span>
                  </Button>
                </Link>
                <Link to="/navigate">
                  <Button variant="outline" size="lg">
                    <Compass className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                    <span>Experience 3D Navigation</span>
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* Interactive 3D Library Preview Card */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-4 shadow-[var(--is-shadow-md)]">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-semibold text-[var(--is-text)]">
                      Interactive 3D Library Preview
                    </p>
                    <p className="text-xs text-[var(--is-text-muted)]">
                      Drag to orbit · Single-floor smart library demonstration
                    </p>
                  </div>
                  {layout.floors.length > 1 ? (
                    <div className="flex items-center gap-1 rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] p-1">
                      {layout.floors.map((floor) => (
                        <button
                          key={floor.id}
                          type="button"
                          onClick={() => setPreviewFloorId(floor.id)}
                          className={cn(
                            'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                            previewFloorId === floor.id
                              ? 'bg-brand-blue text-white'
                              : 'text-[var(--is-text-muted)] hover:text-[var(--is-text)]',
                          )}
                        >
                          F{floor.level}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <Badge variant="teal">Main Hall</Badge>
                  )}
                </div>

                <div className="h-72 w-full overflow-hidden rounded-xl border border-[var(--is-border)] bg-slate-900/5 dark:bg-slate-950/60 sm:h-80">
                  {webglReady ? (
                    <ErrorBoundary fallbackTitle="3D preview fallback active">
                      <Suspense fallback={<Skeleton className="h-full w-full" />}>
                        <LazyHero3DPreview
                          layout={layout}
                          floorId={previewFloorId}
                          highlightRackId={highlightedRack?.id ?? ''}
                        />
                      </Suspense>
                    </ErrorBoundary>
                  ) : (
                    <div className="p-4">
                      <FloorMiniMap
                        layout={layout}
                        floorId={previewFloorId}
                        highlightRackId={highlightedRack?.id}
                      />
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--is-text-muted)]">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                    Highlighted: {highlightedRack?.label ?? 'Library Rack'}
                  </span>
                  <Link
                    to="/navigate"
                    className="inline-flex items-center gap-1 font-medium text-brand-blue hover:underline dark:text-brand-cyan"
                  >
                    <span>Open full 3D navigator</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Popular Books */}
      <section aria-labelledby="popular-books-heading">
        <Container size="xl" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="blue">Catalog Highlights (Demo)</Badge>
              <h2
                id="popular-books-heading"
                className="mt-2 font-display text-2xl font-bold text-[var(--is-text)]"
              >
                Popular Technical & Academic Titles
              </h2>
            </div>
            <Link to="/explore">
              <Button variant="outline" size="sm">
                <span>View all {books.length} books</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popularBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </Container>
      </section>

      {/* Browse by Subjects */}
      <section aria-labelledby="subjects-heading">
        <Container size="xl" className="space-y-5">
          <div>
            <h2
              id="subjects-heading"
              className="font-display text-2xl font-bold text-[var(--is-text)]"
            >
              Browse by Subject
            </h2>
            <p className="mt-1 text-sm text-[var(--is-text-muted)]">
              Jump directly to filtered collections across computing, electronics, mathematics, and
              study skills.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {ALL_SUBJECTS.map((subject) => (
              <Link
                key={subject}
                to={`/explore?subject=${encodeURIComponent(subject)}`}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] px-3.5 py-2 text-sm font-medium text-[var(--is-text)] shadow-[var(--is-shadow-sm)] transition-all hover:-translate-y-0.5 hover:border-brand-blue hover:text-brand-blue dark:hover:border-brand-cyan dark:hover:text-brand-cyan"
              >
                <Layers className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                <span>{subject}</span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* How IntelliShelf Works */}
      <section
        aria-labelledby="how-it-works-heading"
        className="bg-[var(--is-surface)] py-14 border-y border-[var(--is-border)]"
      >
        <Container size="xl" className="space-y-8">
          <div className="max-w-2xl">
            <Badge variant="cyan">Workflow</Badge>
            <h2
              id="how-it-works-heading"
              className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl"
            >
              How IntelliShelf Works
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon
              return (
                <Card key={item.step} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue dark:bg-brand-cyan/15 dark:text-brand-cyan">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-xl font-bold text-[var(--is-border-strong)]">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[var(--is-text)]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
                    {item.description}
                  </p>
                </Card>
              )
            })}
          </div>
        </Container>
      </section>

      {/* 4 Innovation Pillars: Discovery, 3D Navigation, QR, AI Assistant */}
      <section aria-labelledby="pillars-heading">
        <Container size="xl" className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="blue">Smart Discovery</Badge>
              <h3 className="font-display text-xl font-bold text-[var(--is-text)]">
                Copy-Level Availability & Multi-Facet Search
              </h3>
              <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
                Separate book titles from individual physical copies so students immediately see
                which accession copy is free, reserved, or on a specific floor and shelf.
              </p>
            </div>
            <Link to="/explore">
              <Button variant="outline" size="sm">
                Open Explore Catalog
              </Button>
            </Link>
          </Card>

          <Card className="flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="teal">Flagship Innovation</Badge>
              <h3 className="font-display text-xl font-bold text-[var(--is-text)]">
                Interactive A* 3D Indoor Navigation
              </h3>
              <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
                Multi-floor cutaway maps with overview orbit, simulated first-person walkthrough,
                shelf locator highlight, and accessible elevator routing.
              </p>
            </div>
            <Link to="/navigate">
              <Button variant="secondary" size="sm">
                Launch 3D Navigator
              </Button>
            </Link>
          </Card>

          <Card className="flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="cyan">QR Identification</Badge>
              <h3 className="font-display text-xl font-bold text-[var(--is-text)]">
                Book & Location QR Checkpoints
              </h3>
              <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
                Scan any physical copy QR or shelf checkpoint using camera, uploaded image, or
                manual payload verification to jump straight into navigation or checkout details.
              </p>
            </div>
            <Link to="/student/scan">
              <Button variant="outline" size="sm">
                Open QR Scanner
              </Button>
            </Link>
          </Card>

          <Card className="flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="blue">AI Library Assistant (Demo)</Badge>
              <h3 className="font-display text-xl font-bold text-[var(--is-text)]">
                Catalog-Grounded Study & Shelf Guidance
              </h3>
              <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
                Ask natural questions like &ldquo;Where is Operating System Concepts?&rdquo; or
                &ldquo;Find beginner-friendly Java books&rdquo; with direct navigation shortcuts.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/assistant?q=Where%20is%20Operating%20System%20Concepts%3F">
                <Button variant="primary" size="sm">
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Try Library Assistant</span>
                </Button>
              </Link>
            </div>
          </Card>
        </Container>
      </section>

      {/* Benefits for Students & Librarians */}
      <section aria-labelledby="benefits-heading">
        <Container size="xl" className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-5 w-5 text-brand-blue dark:text-brand-cyan"
                aria-hidden="true"
              />
              <h2
                id="benefits-heading"
                className="font-display text-xl font-bold text-[var(--is-text)]"
              >
                Benefits for Students
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--is-text-secondary)]">
              <li>• Eliminate wandering across aisles with exact Rack & Shelf wayfinding.</li>
              <li>
                • Inspect available copies and reserve alternatives before walking to the floor.
              </li>
              <li>
                • Track borrowed books, reading progress, reading lists, and due-date reminders.
              </li>
              <li>• Confirm your starting location inside the library with QR checkpoints.</li>
            </ul>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand-teal" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[var(--is-text)]">
                Benefits for Librarians
              </h2>
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--is-text-secondary)]">
              <li>
                • Manage titles and individual physical copies independently with accession IDs.
              </li>
              <li>• Edit racks, aisles, and checkpoints in a unified 2D/3D layout editor.</li>
              <li>• Generate printable, versioned QR labels for copies, racks, and entrances.</li>
              <li>
                • Process borrowing, returns, reservations, and CSV analytics from one portal.
              </li>
            </ul>
          </Card>
        </Container>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading">
        <Container size="md" className="space-y-6">
          <h2 id="faq-heading" className="font-display text-2xl font-bold text-[var(--is-text)]">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-semibold text-[var(--is-text)]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-[var(--is-text-muted)] transition-transform',
                        isOpen && 'rotate-180',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-[var(--is-border)] px-5 py-3.5 text-sm leading-relaxed text-[var(--is-text-muted)]">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </Container>
      </section>

      {/* Final Call to Action */}
      <section aria-labelledby="cta-heading">
        <Container size="xl">
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-brand-blue/25 bg-brand-navy p-8 text-white shadow-[var(--is-shadow-md)] md:flex-row md:items-center md:p-10">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-brand-cyan uppercase">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Interactive Frontend Demonstration</span>
              </div>
              <h2 id="cta-heading" className="font-display text-2xl font-bold sm:text-3xl">
                Ready to experience IntelliShelf?
              </h2>
              <p className="text-sm text-slate-300">
                Explore all 102 demonstration titles, test 3D A* wayfinding, or preview the Student
                and Librarian portals.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {isAuthenticated ? (
                <>
                  <Link to={authRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard'}>
                    <Button variant="primary" size="lg">
                      Open My Dashboard
                    </Button>
                  </Link>
                  <Link to="/explore">
                    <Button
                      variant="outline"
                      size="lg"
                      className="border-slate-600 bg-slate-800/70 text-white hover:bg-slate-800"
                    >
                      Explore Catalog
                    </Button>
                  </Link>
                </>
              ) : showExplicitDemo ? (
                <>
                  <Link to="/student/dashboard">
                    <Button variant="primary" size="lg">
                      Student Portal Demo
                    </Button>
                  </Link>
                  <Link to="/admin/dashboard">
                    <Button
                      variant="outline"
                      size="lg"
                      className="border-slate-600 bg-slate-800/70 text-white hover:bg-slate-800"
                    >
                      Librarian Portal Demo
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="primary" size="lg">
                      Sign In to IntelliShelf
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button
                      variant="outline"
                      size="lg"
                      className="border-slate-600 bg-slate-800/70 text-white hover:bg-slate-800"
                    >
                      Create Student Account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </Container>
      </section>
    </div>
  )
}
