import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as envModule from '@/config/env'
import { INITIAL_BOOKS } from '@/data/books'
import { INITIAL_COPIES } from '@/data/copies'
import { DEFAULT_LIBRARY_LAYOUT } from '@/data/libraryLayout'
import * as supabaseClientModule from '@/lib/supabase/client'
import { lookupQRCodeInDatabase, uploadBookCoverFile } from '@/services/supabase/catalogService'
import {
  borrowCopyRpc,
  requestLoanRenewalRpc,
  reserveBookRpc,
  returnCopyByQrRpc,
  returnCopyRpc,
  reviewRenewalRequestRpc,
} from '@/services/supabase/circulationService'
import { runReminderProcessorRpc, setStudentStatusAdminRpc } from '@/services/supabase/adminService'
import { createAssistantService } from '@/services/supabase/assistantService'

describe('Supabase Backend Service Layer Contracts & Validation', () => {
  beforeEach(() => {
    vi.spyOn(envModule, 'isSupabaseConfigured').mockReturnValue(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('rejects non-image MIME types and >5MB files in uploadBookCoverFile', async () => {
    const exeFile = new File(['MZ'], 'payload.exe', { type: 'application/x-msdownload' })
    await expect(uploadBookCoverFile(exeFile, 'book-001')).rejects.toThrow(
      /Only JPEG, PNG, or WebP/i,
    )

    const largeBytes = new Uint8Array(5 * 1024 * 1024 + 128)
    const oversizedImg = new File([largeBytes], 'huge.png', { type: 'image/png' })
    await expect(uploadBookCoverFile(oversizedImg, 'book-001')).rejects.toThrow(/5 MB or smaller/i)
  })

  it('propagates PostgreSQL RPC authorization and concurrency errors explicitly', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { id: '00000000-0000-0000-0000-000000000001' },
              error: null,
            }),
          }),
          or: () => ({
            maybeSingle: async () => ({
              data: { id: '00000000-0000-0000-0000-000000000001' },
              error: null,
            }),
          }),
        }),
      }),
      rpc: vi.fn(async (fnName: string) => ({
        data: null,
        error: { message: `Simulated RPC rejection for ${fnName}` },
      })),
    }

    vi.spyOn(supabaseClientModule, 'requireSupabaseClient').mockReturnValue(fakeSupabase as never)

    await expect(reserveBookRpc('book-001')).rejects.toThrow(
      /Simulated RPC rejection for reserve_book/i,
    )
    await expect(borrowCopyRpc('stu-uuid', 'copy-0001')).rejects.toThrow(
      /Simulated RPC rejection for borrow_physical_copy/i,
    )
    await expect(returnCopyRpc('loan-uuid')).rejects.toThrow(
      /Simulated RPC rejection for return_physical_copy/i,
    )
    await expect(returnCopyByQrRpc('INTELLISHELF:v1:book:copy-0001')).rejects.toThrow(
      /Simulated RPC rejection for return_copy_by_qr/i,
    )
    await expect(requestLoanRenewalRpc({ loanId: 'loan-uuid' })).rejects.toThrow(
      /Simulated RPC rejection for request_loan_renewal/i,
    )
    await expect(
      reviewRenewalRequestRpc({ requestId: 'req-uuid', decision: 'approved' }),
    ).rejects.toThrow(/Simulated RPC rejection for review_renewal_request/i)
    await expect(setStudentStatusAdminRpc('stu-uuid', 'suspended')).rejects.toThrow(
      /Simulated RPC rejection for librarian_set_student_status/i,
    )
  })

  it('invokes process-reminders Edge Function or falls back to PostgreSQL RPC cleanly', async () => {
    const fakeSupabase = {
      functions: {
        invoke: vi.fn(async () => ({
          data: {
            ok: true,
            summary: {
              overdueUpdated: 2,
              remindersCreated: 3,
              processedAt: '2026-12-16T18:00:00Z',
            },
            emailDelivery: { status: 'in_app_only_missing_resend_secrets' },
          },
          error: null,
        })),
      },
    }
    vi.spyOn(supabaseClientModule, 'requireSupabaseClient').mockReturnValue(fakeSupabase as never)
    const res = await runReminderProcessorRpc()
    expect(res.overdueUpdated).toBe(2)
    expect(res.remindersCreated).toBe(3)
    expect(res.emailStatus).toBe('in_app_only_missing_resend_secrets')
  })

  it('validates persistent QR payloads against qr_identifiers', async () => {
    const fakeSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                entity_type: 'book_copy',
                label: 'Copy IS-A1-0001',
                book_copy_id: 'copy-uuid-1',
              },
              error: null,
            }),
          }),
        }),
      }),
    }
    vi.spyOn(supabaseClientModule, 'requireSupabaseClient').mockReturnValue(fakeSupabase as never)

    const found = await lookupQRCodeInDatabase('INTELLISHELF:v1:book:copy-0001')
    expect(found).toEqual({
      found: true,
      entityType: 'book_copy',
      label: 'Copy IS-A1-0001',
      copyAccession: 'copy-uuid-1',
    })
  })

  it('handles unconfigured Gemini Edge Function transparently without fabricating AI responses', async () => {
    const fakeClient = {
      auth: {
        getSession: vi.fn(async () => ({
          data: { session: { access_token: 'mock-jwt' } },
        })),
      },
      functions: {
        invoke: vi.fn(async () => ({
          data: {
            status: 'gemini-not-configured',
            error: 'Server Gemini API secret (GEMINI_API_KEY) is not configured.',
          },
          error: null,
        })),
      },
    }
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(fakeClient as never)

    const assistant = createAssistantService({
      books: INITIAL_BOOKS.slice(0, 6),
      copies: INITIAL_COPIES.slice(0, 12),
      layout: DEFAULT_LIBRARY_LAYOUT,
    })

    expect(assistant.mode).toBe('gemini-proxy')
    const reply = await assistant.sendMessage('Where is Operating System Concepts?', [])
    expect(reply.isDemoNotice).toBe(true)
    expect(reply.groundingSource).toBe('local-catalog-fallback')
    expect(reply.content).toContain('Fallback notice:')
  })

  it('returns grounded Gemini Edge Function reply & surfaces rate limits cleanly', async () => {
    const fakeClient = {
      auth: {
        getSession: vi.fn(async () => ({
          data: { session: { access_token: 'mock-jwt' } },
        })),
      },
      functions: {
        invoke: vi
          .fn()
          .mockResolvedValueOnce({
            data: {
              status: 'ok',
              reply: 'Operating System Concepts is on Rack B1.',
              modelUsed: 'gemini-3.5-flash-lite',
              groundingSource: 'gemini-db-grounded',
              referencedBookIds: ['book-031'],
              bookReasons: { 'book-031': 'Direct catalog match' },
            },
            error: null,
          })
          .mockResolvedValueOnce({
            data: {
              status: 'rate-limited',
              error: 'Too many rapid AI requests. Please wait 25s and retry.',
              retryAfterSeconds: 25,
            },
            error: null,
          }),
      },
    }
    vi.spyOn(supabaseClientModule, 'getSupabaseClient').mockReturnValue(fakeClient as never)

    const assistant = createAssistantService({
      books: INITIAL_BOOKS.slice(0, 6),
      copies: INITIAL_COPIES.slice(0, 12),
      layout: DEFAULT_LIBRARY_LAYOUT,
    })

    const liveReply = await assistant.sendMessage('Where is Operating System Concepts?', [], {
      recentBookIds: ['book-031'],
    })
    expect(liveReply.isDemoNotice).toBe(false)
    expect(liveReply.modelUsed).toBe('gemini-3.5-flash-lite')
    expect(liveReply.recommendedBookIds).toEqual(['book-031'])
    expect(liveReply.bookReasons?.['book-031']).toBe('Direct catalog match')

    await expect(assistant.sendMessage('Too fast', [])).rejects.toThrow(/wait 25s/i)
  })
})
