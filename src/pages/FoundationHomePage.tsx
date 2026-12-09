import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Compass,
  Palette,
  QrCode,
  Search,
  ShieldCheck,
  Type,
} from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Container, PageHeader } from '@/components/layout'
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  ThemeToggle,
} from '@/components/ui'
import { useTheme } from '@/hooks/useTheme'

const BRAND_TOKENS = [
  {
    name: 'Brand Navy',
    hex: '#0F172A',
    role: 'Primary dark canvas & structural anchor',
    swatchClass: 'bg-brand-navy',
  },
  {
    name: 'Brand Blue',
    hex: '#2563EB',
    role: 'Primary actions & accessible focus rings',
    swatchClass: 'bg-brand-blue',
  },
  {
    name: 'Brand Teal',
    hex: '#0D9488',
    role: 'Live availability & spatial wayfinding',
    swatchClass: 'bg-brand-teal',
  },
  {
    name: 'Brand Cyan',
    hex: '#06B6D4',
    role: 'AI intelligence & interactive highlights',
    swatchClass: 'bg-brand-cyan',
  },
  {
    name: 'Light Canvas',
    hex: '#F8FAFC',
    role: 'Daytime reading & catalog surface',
    swatchClass: 'bg-brand-light border border-slate-300',
  },
] as const

const PLANNED_MODULES = [
  {
    title: 'Smart Discovery',
    to: '/discovery',
    badge: 'Phase 2',
    description: 'Search, filtering, and real-time shelf availability indicators.',
    icon: BookOpen,
  },
  {
    title: '3D Indoor Navigation',
    to: '/navigation-3d',
    badge: 'Phase 3',
    description: 'Three.js + React Three Fiber floor maps and shelf routing.',
    icon: Compass,
  },
  {
    title: 'QR Shelf Scan',
    to: '/qr',
    badge: 'Phase 3',
    description: 'Instant QR-based book identification and shelf verification.',
    icon: QrCode,
  },
  {
    title: 'AI Library Assistant',
    to: '/assistant',
    badge: 'Phase 4',
    description: 'Guided book selection, topic matching, and research assistance.',
    icon: Bot,
  },
  {
    title: 'Librarian Console',
    to: '/librarian',
    badge: 'Phase 5',
    description: 'Inventory management, shelf telemetry, and curation workflows.',
    icon: ShieldCheck,
  },
] as const

const FOUNDATION_CHECKLIST = [
  'React 19 + TypeScript + Vite + Tailwind CSS v4',
  'Zustand theme state with light, dark, and system modes',
  'React Router v7 layout and modular route foundation',
  'Motion, Lucide icons, Three.js, R3F, and Drei installed',
  'ESLint, Prettier, Vitest, and Playwright configured',
] as const

/**
 * Phase 1 foundation overview presenting IntelliShelf tokens, primitives, and module boundaries.
 */
export function FoundationHomePage() {
  const { theme, resolvedTheme } = useTheme()

  return (
    <Container className="space-y-10">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      >
        <PageHeader
          badge="Phase 1 · Project Foundation"
          badgeVariant="teal"
          title="Find Smarter. Navigate Faster. Learn Better."
          description="IntelliShelf is an AI-powered smart library management and 3D indoor navigation platform. This foundation establishes the design system, theme engine, state store, routing, and testing toolchain."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <Link to="/discovery">
                <Button variant="primary">
                  <span>Explore Modules</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/navigation-3d">
                <Button variant="outline">3D Map Stub</Button>
              </Link>
            </div>
          }
        />
      </motion.div>

      <section aria-labelledby="brand-tokens-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-brand-teal dark:text-brand-cyan" aria-hidden="true" />
            <h2
              id="brand-tokens-heading"
              className="font-display text-lg font-semibold text-[var(--is-text)]"
            >
              Brand Color System
            </h2>
          </div>
          <span className="text-xs font-medium text-[var(--is-text-muted)]">
            Active theme: {resolvedTheme} ({theme})
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {BRAND_TOKENS.map((token) => (
            <Card key={token.hex} interactive className="p-4">
              <div
                className={`mb-3 h-14 w-full rounded-xl ${token.swatchClass}`}
                aria-hidden="true"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-[var(--is-text)]">
                  {token.name}
                </span>
                <code className="rounded bg-[var(--is-surface-muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--is-text-secondary)]">
                  {token.hex}
                </code>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--is-text-muted)]">
                {token.role}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="primitives-heading" className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Type className="h-4 w-4 text-brand-blue dark:text-brand-cyan" aria-hidden="true" />
                <CardTitle id="primitives-heading">Typography & Design System Primitives</CardTitle>
              </div>
              <ThemeToggle />
            </div>
            <CardDescription>
              Plus Jakarta Sans anchors headings and spatial labels, paired with Inter for catalog
              records, wayfinding steps, and AI responses.
            </CardDescription>
          </CardHeader>

          <div className="space-y-5">
            <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-4">
              <p className="font-display text-xl font-bold tracking-tight text-[var(--is-text)]">
                Plus Jakarta Sans · Display Heading Hierarchy
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--is-text-secondary)]">
                Inter · Engineered for high-clarity shelf call numbers, real-time availability
                statuses, and multi-floor navigation prompts.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Catalog Search Input"
                placeholder="Search title, ISBN, or shelf code..."
                icon={<Search className="h-4 w-4" />}
                hint="Connected to discovery module in Phase 2."
                readOnly
              />
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--is-border)] p-4">
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--is-text-muted)]">
                  Status Badges & Controls
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="teal">Available · Floor 2</Badge>
                  <Badge variant="blue">3D Route</Badge>
                  <Badge variant="cyan">AI Ready</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="primary">
                    Primary
                  </Button>
                  <Button size="sm" variant="secondary">
                    Teal
                  </Button>
                  <Button size="sm" variant="outline">
                    Outline
                  </Button>
                  <Button size="sm" variant="ghost">
                    Ghost
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Phase 1 Readiness</CardTitle>
            <CardDescription>
              Verified tooling and architectural foundations ready for upcoming feature phases.
            </CardDescription>
          </CardHeader>
          <ul className="space-y-3">
            {FOUNDATION_CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--is-text)]">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal dark:text-brand-cyan"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section aria-labelledby="modules-heading" className="space-y-4">
        <h2
          id="modules-heading"
          className="font-display text-lg font-semibold text-[var(--is-text)]"
        >
          Feature Module Boundaries
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLANNED_MODULES.map((mod) => {
            const Icon = mod.icon
            return (
              <Link key={mod.to} to={mod.to} className="group block rounded-2xl">
                <Card interactive className="h-full">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--is-surface-muted)] text-brand-blue dark:text-brand-cyan">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <Badge variant="neutral">{mod.badge}</Badge>
                  </div>
                  <CardTitle className="group-hover:text-brand-blue dark:group-hover:text-brand-cyan">
                    {mod.title}
                  </CardTitle>
                  <CardDescription className="mt-1.5">{mod.description}</CardDescription>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>
    </Container>
  )
}
