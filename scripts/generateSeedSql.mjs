import fs from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'vite'

function sqlStr(value) {
  if (value === null || value === undefined) return 'null'
  return `'${String(value).replace(/'/g, "''")}'`
}

function sqlNum(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'null'
  return String(Number(value))
}

function sqlBool(value) {
  return value ? 'true' : 'false'
}

function sqlTextArray(arr) {
  if (!arr || arr.length === 0) return `'{}'::text[]`
  const items = arr.map((item) => `"${String(item).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`)
  return `${sqlStr(`{${items.join(',')}}`)}::text[]`
}

function slugify(input) {
  return String(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function main() {
  const server = await createServer({
    root: process.cwd(),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })

  try {
    const { INITIAL_BOOKS } = await server.ssrLoadModule('/src/data/books.ts')
    const { INITIAL_COPIES } = await server.ssrLoadModule('/src/data/copies.ts')
    const { DEFAULT_LIBRARY_LAYOUT } = await server.ssrLoadModule('/src/data/libraryLayout.ts')
    const { INITIAL_SETTINGS } = await server.ssrLoadModule('/src/data/seedState.ts')
    const { encodeQRPayload } = await server.ssrLoadModule('/src/features/qr/qrCodec.ts')

    const lines = []
    lines.push('-- IntelliShelf Phase 2 — Deterministic Idempotent Development Seed')
    lines.push('-- Generated directly from src/data/{books,copies,libraryLayout,seedState}.ts')
    lines.push(
      '-- Contains demonstration catalog, physical copies, 3D layout, QR codes, and rules.',
    )
    lines.push('-- Contains NO real student PII, passwords, or API credentials.')
    lines.push('')
    lines.push('begin;')
    lines.push('')

    // 1. Library Settings
    lines.push('-- 1. Library Settings (Singleton id=1)')
    lines.push(
      `insert into public.library_settings (id, library_name, opening_hours, default_loan_days, max_borrow_limit, max_reservations_limit, default_start_node_key, accessible_route_default, qr_prefix)`,
    )
    lines.push(
      `values (1, ${sqlStr(INITIAL_SETTINGS.libraryName)}, ${sqlStr(INITIAL_SETTINGS.openingHours)}, ${sqlNum(INITIAL_SETTINGS.defaultLoanDays)}, ${sqlNum(INITIAL_SETTINGS.maxBorrowLimit)}, ${sqlNum(INITIAL_SETTINGS.maxReservationsLimit)}, ${sqlStr(INITIAL_SETTINGS.defaultStartNodeId)}, ${sqlBool(INITIAL_SETTINGS.accessibleRouteDefault)}, ${sqlStr(INITIAL_SETTINGS.qrPrefix)})`,
    )
    lines.push(
      `on conflict (id) do update set library_name = excluded.library_name, opening_hours = excluded.opening_hours, default_loan_days = excluded.default_loan_days, max_borrow_limit = excluded.max_borrow_limit, max_reservations_limit = excluded.max_reservations_limit;`,
    )
    lines.push('')

    // 2. Single-Floor 3D Library Layout
    lines.push(
      '-- 2. Active Library Layout, Floors, Sections, Racks, Shelves, Obstacles, Navigation Graph',
    )
    lines.push(`do $$`)
    lines.push(`declare`)
    lines.push(`  v_layout_id uuid;`)
    lines.push(`  v_rack_id uuid;`)
    lines.push(`begin`)
    lines.push(
      `  select id into v_layout_id from public.library_layouts where is_active = true limit 1;`,
    )
    lines.push(`  if v_layout_id is null then`)
    lines.push(
      `    insert into public.library_layouts (name, version, is_active, width_m, depth_m) values (${sqlStr(DEFAULT_LIBRARY_LAYOUT.name)}, ${sqlNum(DEFAULT_LIBRARY_LAYOUT.version)}, true, ${sqlNum(DEFAULT_LIBRARY_LAYOUT.floors[0]?.width ?? 34)}, ${sqlNum(DEFAULT_LIBRARY_LAYOUT.floors[0]?.depth ?? 24)}) returning id into v_layout_id;`,
    )
    lines.push(`  end if;`)

    for (const fl of DEFAULT_LIBRARY_LAYOUT.floors) {
      lines.push(
        `  insert into public.library_floors (layout_id, floor_code, level, name, short_name, width, depth, elevation_y) values (v_layout_id, ${sqlStr(fl.id)}, ${sqlNum(fl.level)}, ${sqlStr(fl.name)}, ${sqlStr(fl.shortName)}, ${sqlNum(fl.width)}, ${sqlNum(fl.depth)}, ${sqlNum(fl.elevationY)}) on conflict (layout_id, floor_code) do update set name = excluded.name, width = excluded.width, depth = excluded.depth;`,
      )
    }

    for (const sec of DEFAULT_LIBRARY_LAYOUT.sections) {
      lines.push(
        `  insert into public.library_sections (layout_id, floor_code, section_code, name, subject_area, color, x, z, width, depth) values (v_layout_id, ${sqlStr(sec.floorId)}, ${sqlStr(sec.id)}, ${sqlStr(sec.name)}, ${sqlStr(sec.subjectArea)}, ${sqlStr(sec.color)}, ${sqlNum(sec.bounds.x)}, ${sqlNum(sec.bounds.z)}, ${sqlNum(sec.bounds.width)}, ${sqlNum(sec.bounds.depth)}) on conflict (layout_id, section_code) do update set name = excluded.name, subject_area = excluded.subject_area, color = excluded.color, x = excluded.x, z = excluded.z, width = excluded.width, depth = excluded.depth;`,
      )
    }

    for (const rack of DEFAULT_LIBRARY_LAYOUT.racks) {
      lines.push(
        `  insert into public.racks (layout_id, floor_code, section_code, rack_code, legacy_rack_id, label, subject, x, z, width, depth, rotation_y, shelf_count, access_node_key) values (v_layout_id, ${sqlStr(rack.floorId)}, ${sqlStr(rack.sectionId)}, ${sqlStr(rack.code)}, ${sqlStr(rack.id)}, ${sqlStr(rack.label)}, ${sqlStr(rack.subject)}, ${sqlNum(rack.x)}, ${sqlNum(rack.z)}, ${sqlNum(rack.width)}, ${sqlNum(rack.depth)}, ${sqlNum(rack.rotationY)}, ${sqlNum(rack.shelfCount)}, ${sqlStr(rack.accessNodeId)}) on conflict (layout_id, rack_code) do update set label = excluded.label, subject = excluded.subject, x = excluded.x, z = excluded.z, width = excluded.width, depth = excluded.depth, rotation_y = excluded.rotation_y, shelf_count = excluded.shelf_count, access_node_key = excluded.access_node_key returning id into v_rack_id;`,
      )
      for (const shelf of rack.shelves) {
        lines.push(
          `  insert into public.shelves (rack_id, shelf_number, label, capacity, subject_tag) values (v_rack_id, ${sqlNum(shelf.shelfNumber)}, ${sqlStr(shelf.label)}, ${sqlNum(shelf.capacity)}, ${sqlStr(shelf.subjectTag)}) on conflict (rack_id, shelf_number) do update set label = excluded.label, capacity = excluded.capacity, subject_tag = excluded.subject_tag;`,
        )
      }
    }

    for (const fix of DEFAULT_LIBRARY_LAYOUT.fixtures) {
      lines.push(
        `  insert into public.library_obstacles (layout_id, floor_code, obstacle_code, kind, label, x, z, width, depth, height, rotation_y) values (v_layout_id, ${sqlStr(fix.floorId)}, ${sqlStr(fix.id)}, ${sqlStr(fix.kind)}, ${sqlStr(fix.label)}, ${sqlNum(fix.x)}, ${sqlNum(fix.z)}, ${sqlNum(fix.width)}, ${sqlNum(fix.depth)}, ${sqlNum(fix.height)}, ${sqlNum(fix.rotationY ?? 0)}) on conflict (layout_id, obstacle_code) do update set kind = excluded.kind, label = excluded.label, x = excluded.x, z = excluded.z, width = excluded.width, depth = excluded.depth;`,
      )
    }

    for (const node of DEFAULT_LIBRARY_LAYOUT.nodes) {
      lines.push(
        `  insert into public.navigation_nodes (layout_id, floor_code, node_key, label, kind, x, z, is_checkpoint, accessible) values (v_layout_id, ${sqlStr(node.floorId)}, ${sqlStr(node.id)}, ${sqlStr(node.label)}, ${sqlStr(node.kind)}, ${sqlNum(node.x)}, ${sqlNum(node.z)}, ${sqlBool(Boolean(node.isCheckpoint))}, ${sqlBool(node.accessible !== false)}) on conflict (layout_id, node_key) do update set label = excluded.label, kind = excluded.kind, x = excluded.x, z = excluded.z, is_checkpoint = excluded.is_checkpoint, accessible = excluded.accessible;`,
      )
    }

    for (const edge of DEFAULT_LIBRARY_LAYOUT.edges) {
      lines.push(
        `  insert into public.navigation_edges (layout_id, from_node_key, to_node_key, weight, is_vertical, vertical_kind, accessible) values (v_layout_id, ${sqlStr(edge.from)}, ${sqlStr(edge.to)}, ${sqlNum(edge.weight)}, ${sqlBool(Boolean(edge.isVertical))}, ${sqlStr(edge.verticalKind ?? null)}, ${sqlBool(edge.accessible !== false)}) on conflict (layout_id, from_node_key, to_node_key) do update set weight = excluded.weight, accessible = excluded.accessible;`,
      )
    }

    lines.push(`end $$;`)
    lines.push('')

    // 3. Categories & Authors
    lines.push('-- 3. Normalized Categories & Authors')
    const subjects = Array.from(new Set(INITIAL_BOOKS.map((b) => b.subject)))
    for (const subj of subjects) {
      const bookSample = INITIAL_BOOKS.find((b) => b.subject === subj)
      lines.push(
        `insert into public.categories (name, slug, subject_tag, color_hex) values (${sqlStr(subj)}, ${sqlStr(slugify(subj))}, ${sqlStr(subj)}, ${sqlStr(bookSample?.coverAccent ?? '#2563EB')}) on conflict (name) do update set color_hex = excluded.color_hex;`,
      )
    }

    const authorMap = new Map()
    for (const b of INITIAL_BOOKS) {
      const slug = slugify(b.author)
      if (!authorMap.has(slug)) {
        authorMap.set(slug, b.author)
      }
    }
    for (const [slug, name] of authorMap.entries()) {
      lines.push(
        `insert into public.authors (name, slug) values (${sqlStr(name)}, ${sqlStr(slug)}) on conflict (slug) do update set name = excluded.name;`,
      )
    }
    lines.push('')

    // 4. Books + Relations
    lines.push('-- 4. Catalog Books (102 Titles)')
    for (const b of INITIAL_BOOKS) {
      const slug = slugify(`${b.title}-${b.id}`)
      lines.push(
        `insert into public.books (legacy_code, title, slug, author_display, description, subject, category, difficulty, topics, edition, publisher, publication_year, isbn, cover_url, cover_motif, cover_accent, cover_secondary, call_number, pages) values (${sqlStr(b.id)}, ${sqlStr(b.title)}, ${sqlStr(slug)}, ${sqlStr(b.author)}, ${sqlStr(b.description)}, ${sqlStr(b.subject)}, ${sqlStr(b.category)}, ${sqlStr(b.difficulty)}::public.book_difficulty, ${sqlTextArray(b.topics)}, ${sqlStr(b.edition ?? null)}, ${sqlStr(b.publisher ?? null)}, ${sqlNum(b.publicationYear ?? null)}, ${sqlStr(b.isbn ?? null)}, ${sqlStr(b.coverUrl ?? null)}, ${sqlStr(b.coverMotif ?? null)}, ${sqlStr(b.coverAccent)}, ${sqlStr(b.coverSecondary)}, ${sqlStr(b.callNumber)}, ${sqlNum(b.pages ?? null)}) on conflict (legacy_code) do update set title = excluded.title, description = excluded.description, subject = excluded.subject, cover_accent = excluded.cover_accent, cover_secondary = excluded.cover_secondary;`,
      )
      lines.push(
        `insert into public.book_authors (book_id, author_id, display_order) select bk.id, au.id, 1 from public.books bk, public.authors au where bk.legacy_code = ${sqlStr(b.id)} and au.slug = ${sqlStr(slugify(b.author))} on conflict do nothing;`,
      )
      lines.push(
        `insert into public.book_categories (book_id, category_id, is_primary) select bk.id, cat.id, true from public.books bk, public.categories cat where bk.legacy_code = ${sqlStr(b.id)} and cat.name = ${sqlStr(b.subject)} on conflict do nothing;`,
      )
    }
    lines.push('')

    // 5. Physical Copies (consistent authoritative initial status without orphaned loans)
    lines.push('-- 5. Physical Book Copies (238 Authoritative Copies)')
    for (const c of INITIAL_COPIES) {
      const safeStatus = c.status === 'maintenance' ? 'maintenance' : 'available'
      lines.push(
        `insert into public.book_copies (legacy_code, book_id, accession_number, floor_code, section_code, rack_id, shelf_id, shelf_number, status, condition, qr_identifier) select ${sqlStr(c.id)}, bk.id, ${sqlStr(c.accessionNumber)}, ${sqlStr(c.floorId)}, ${sqlStr(c.sectionId)}, rk.id, sh.id, ${sqlNum(c.shelfNumber)}, ${sqlStr(safeStatus)}::public.copy_status, ${sqlStr(c.condition)}::public.copy_condition, ${sqlStr(c.qrCodeValue)} from public.books bk left join public.racks rk on rk.legacy_rack_id = ${sqlStr(c.rackId)} left join public.shelves sh on sh.rack_id = rk.id and sh.shelf_number = ${sqlNum(c.shelfNumber)} where bk.legacy_code = ${sqlStr(c.bookId)} on conflict (accession_number) do update set rack_id = excluded.rack_id, shelf_id = excluded.shelf_id, shelf_number = excluded.shelf_number, qr_identifier = excluded.qr_identifier;`,
      )
    }
    lines.push('')

    // 6. Persistent QR Registry (Copies + Racks + Navigation Checkpoints)
    lines.push('-- 6. Persistent QR Registry')
    for (const c of INITIAL_COPIES) {
      lines.push(
        `insert into public.qr_identifiers (payload, payload_version, entity_type, book_copy_id, floor_code, label) select ${sqlStr(c.qrCodeValue)}, 1, 'book_copy'::public.qr_entity_type, bc.id, ${sqlStr(c.floorId)}, ${sqlStr(`Copy ${c.accessionNumber}`)} from public.book_copies bc where bc.accession_number = ${sqlStr(c.accessionNumber)} on conflict (payload) do nothing;`,
      )
    }
    for (const rack of DEFAULT_LIBRARY_LAYOUT.racks) {
      const rackPayload = encodeQRPayload({
        v: 1,
        type: 'rack',
        rackId: rack.id,
        floorId: rack.floorId,
        code: rack.code,
      })
      lines.push(
        `insert into public.qr_identifiers (payload, payload_version, entity_type, rack_id, floor_code, label) select ${sqlStr(rackPayload)}, 1, 'rack'::public.qr_entity_type, rk.id, ${sqlStr(rack.floorId)}, ${sqlStr(`Rack ${rack.code} · ${rack.subject}`)} from public.racks rk where rk.rack_code = ${sqlStr(rack.code)} on conflict (payload) do nothing;`,
      )
    }
    for (const node of DEFAULT_LIBRARY_LAYOUT.nodes.filter(
      (n) =>
        n.isCheckpoint || n.kind === 'entrance' || n.kind === 'counter' || n.kind === 'reception',
    )) {
      const locPayload = encodeQRPayload({
        v: 1,
        type: 'location',
        nodeId: node.id,
        floorId: node.floorId,
        label: node.label,
      })
      lines.push(
        `insert into public.qr_identifiers (payload, payload_version, entity_type, navigation_node_id, floor_code, label) select ${sqlStr(locPayload)}, 1, 'checkpoint'::public.qr_entity_type, nn.id, ${sqlStr(node.floorId)}, ${sqlStr(node.label)} from public.navigation_nodes nn where nn.node_key = ${sqlStr(node.id)} on conflict (payload) do nothing;`,
      )
    }

    lines.push('')
    lines.push('commit;')

    await fs.writeFile(path.join(process.cwd(), 'supabase', 'seed.sql'), lines.join('\n'), 'utf8')
    console.log(
      `Generated supabase/seed.sql with ${INITIAL_BOOKS.length} books, ${INITIAL_COPIES.length} physical copies, ${DEFAULT_LIBRARY_LAYOUT.racks.length} racks, ${DEFAULT_LIBRARY_LAYOUT.nodes.length} nav nodes.`,
    )
  } finally {
    await server.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
