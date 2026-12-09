import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = process.cwd()

describe('PostgreSQL Schema, Security & Migration Contracts', () => {
  const schemaSql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/202612090001_initial_schema.sql'),
    'utf8',
  )
  const securitySql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/202612090002_security_rls_and_functions.sql'),
    'utf8',
  )
  const seedSql = fs.readFileSync(path.join(ROOT, 'supabase/seed.sql'), 'utf8')

  it('enables Row Level Security on every public table defined in the schema', () => {
    const tableMatches = Array.from(schemaSql.matchAll(/create table public\.([a-z0-9_]+)\s*\(/gi))
    const tableNames = tableMatches.map((m) => m[1])
    expect(tableNames.length).toBeGreaterThanOrEqual(25)

    for (const table of tableNames) {
      expect(securitySql, `Missing ENABLE ROW LEVEL SECURITY on table public.${table}`).toMatch(
        new RegExp(`alter table public\\.${table} enable row level security;`, 'i'),
      )
    }
  })

  it('sets explicit search_path = public on every SECURITY DEFINER function', () => {
    const allSql = `${schemaSql}\n${securitySql}`
    const blocks = allSql.split(/create or replace function/gi).slice(1)
    expect(blocks.length).toBeGreaterThanOrEqual(10)

    for (const block of blocks) {
      if (/security definer/i.test(block)) {
        expect(block).toMatch(/set search_path = public/i)
      }
    }
  })

  it('uses transactional row locking in concurrency-sensitive circulation functions', () => {
    expect(securitySql).toMatch(/borrow_physical_copy[\s\S]*for update/i)
    expect(securitySql).toMatch(/return_physical_copy[\s\S]*for update/i)
    expect(securitySql).toMatch(/reserve_book[\s\S]*for update skip locked/i)
    expect(schemaSql).toMatch(/idx_loans_one_active_per_copy/i)
  })

  it('keeps seed.sql atomic and free of authentication secrets or passwords', () => {
    expect(seedSql.trim().startsWith('-- IntelliShelf')).toBe(true)
    expect(seedSql).toContain('begin;')
    expect(seedSql).toContain('commit;')
    expect(seedSql).not.toMatch(/service_role|GEMINI_API_KEY|auth\.users/i)
  })
})
