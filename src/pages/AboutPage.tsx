import { BookOpen, Bot, Compass, Cpu, QrCode, ShieldCheck, Users } from 'lucide-react'
import { Container, PageHeader } from '@/components/layout'
import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@/components/ui'

/**
 * Page 6 — Editorial overview of IntelliShelf architecture, problem statement, innovations, and roadmap.
 */
export function AboutPage() {
  return (
    <Container size="lg" className="space-y-12">
      <PageHeader
        badge="About IntelliShelf"
        badgeVariant="teal"
        title="Transforming Physical Libraries Into Intelligent Learning Spaces"
        description="IntelliShelf — AI-Powered Smart Library Management and Navigation System bridges digital discovery with exact physical shelf wayfinding."
      />

      <section className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Problem Statement</CardTitle>
            <CardDescription>
              Traditional library catalogs leave students with abstract call numbers and no visual
              path to the actual physical shelf.
            </CardDescription>
          </CardHeader>
          <p className="text-sm leading-relaxed text-[var(--is-text-secondary)]">
            Students frequently spend valuable study time wandering across floors, guessing rack
            layouts, or discovering at the shelf that the last physical copy was already checked out
            or misplaced.
          </p>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Proposed Solution</CardTitle>
            <CardDescription>
              Unified catalog availability, A* 3D indoor wayfinding, QR verification, and guided AI
              assistance in one platform.
            </CardDescription>
          </CardHeader>
          <p className="text-sm leading-relaxed text-[var(--is-text-secondary)]">
            IntelliShelf connects every physical book copy directly to a live floor, rack, and shelf
            coordinate inside an interactive 3D library model, enabling immediate turn-by-turn
            guidance from entrance or QR checkpoint to shelf.
          </p>
        </Card>
      </section>

      <section aria-labelledby="innovations-heading" className="space-y-5">
        <h2
          id="innovations-heading"
          className="font-display text-2xl font-bold text-[var(--is-text)]"
        >
          Key Technical Innovations
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="space-y-2.5">
            <Compass className="h-5 w-5 text-brand-teal" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-[var(--is-text)]">
              3D Indoor Navigation & A*
            </h3>
            <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
              Interactive multi-floor Three.js cutaway environment paired with obstacle-aware A*
              routing across corridors, stairs, and accessible elevators.
            </p>
          </Card>

          <Card className="space-y-2.5">
            <QrCode className="h-5 w-5 text-brand-blue" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-[var(--is-text)]">
              QR Copy & Location Checkpoints
            </h3>
            <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
              Versioned, schema-validated QR payloads identify individual accession copies and
              update indoor starting checkpoints without unreliable indoor GPS claims.
            </p>
          </Card>

          <Card className="space-y-2.5">
            <Bot className="h-5 w-5 text-brand-cyan" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-[var(--is-text)]">
              AI Library Assistant
            </h3>
            <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
              Currently powered by a local catalog-grounded assistant interface with typed service
              contracts prepared for secure server-side Gemini integration.
            </p>
          </Card>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand-blue" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-[var(--is-text)]">
              Value for Students & Librarians
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
            Students locate available books faster, manage reading lists and reservations, and
            preview exact shelf positions. Librarians administer titles, physical copies, racks,
            printable QR labels, transactions, and 3D floor layouts in a unified portal.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-brand-teal" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-[var(--is-text)]">
              Technology & Future Backend Scope
            </h3>
          </div>
          <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
            Built with React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, Three.js, React Three
            Fiber, Recharts, React Hook Form, Zod, Vitest, and Playwright. Future backend phases
            will connect Supabase (PostgreSQL, Auth, Realtime) and a server-side Gemini API proxy.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Badge variant="neutral">
              <BookOpen className="h-3 w-3" aria-hidden="true" />
              102 Demo Titles
            </Badge>
            <Badge variant="neutral">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Modular Service Contracts
            </Badge>
          </div>
        </Card>
      </section>
    </Container>
  )
}
