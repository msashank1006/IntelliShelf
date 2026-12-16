import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockAuth = {
  signUp: vi.fn(),
  resend: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  signInWithPassword: vi.fn(),
  verifyOtp: vi.fn(),
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
}

vi.mock('@/lib/supabase/client', () => ({
  AUTH_STORAGE_KEY: 'sb-test-auth-token',
  getSupabaseClient: () => ({
    auth: mockAuth,
  }),
}))

import { useAuthStore } from './useAuthStore'

describe('useAuthStore email rate-limit & duplicate submission protection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.sessionStorage.clear()
    useAuthStore.setState({ loading: false, error: null })
  })

  it('translates Supabase rate-limit errors and enforces client cooldown on immediate retries', async () => {
    mockAuth.signUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'email rate limit exceeded' },
    })

    const payload = {
      fullName: 'Aarav Sharma',
      email: 'aarav.rate@college.edu',
      studentCode: 'CS2027-01',
      department: 'Computer Science',
      academicYear: '3rd Year',
      password: 'StrongPassword#2027',
    }

    const first = await useAuthStore.getState().signUpStudent(payload)
    expect(first.ok).toBe(false)
    expect(first.rateLimited).toBe(true)
    expect(first.cooldownSeconds).toBe(180)
    expect(first.error).toMatch(/Too many verification emails/i)

    // Second immediate attempt is blocked locally without hitting Supabase again
    const second = await useAuthStore.getState().signUpStudent(payload)
    expect(second.ok).toBe(false)
    expect(second.rateLimited).toBe(true)
    expect(mockAuth.signUp).toHaveBeenCalledTimes(1)
  })

  it('prevents duplicate concurrent signUp submissions for the same email', async () => {
    let resolveSignUp!: (value: unknown) => void
    mockAuth.signUp.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSignUp = resolve
        }),
    )

    const payload = {
      fullName: 'Diya Nair',
      email: 'diya.concurrent@college.edu',
      studentCode: 'EC2027-09',
      department: 'Electronics',
      academicYear: '2nd Year',
      password: 'StrongPassword#2027',
    }

    const firstPromise = useAuthStore.getState().signUpStudent(payload)
    const duplicateResult = await useAuthStore.getState().signUpStudent(payload)

    expect(duplicateResult.ok).toBe(false)
    expect(duplicateResult.error).toMatch(/already in progress/i)

    resolveSignUp({
      data: { user: { id: 'u1', identities: [{ id: 'id1' }] }, session: null },
      error: null,
    })

    const firstResult = await firstPromise
    expect(firstResult.ok).toBe(true)
    expect(firstResult.requiresVerification).toBe(true)
    expect(mockAuth.signUp).toHaveBeenCalledTimes(1)
  })

  it('detects already-registered users returned with empty identities array', async () => {
    mockAuth.signUp.mockResolvedValueOnce({
      data: { user: { id: 'existing-u1', identities: [] }, session: null },
      error: null,
    })

    const res = await useAuthStore.getState().signUpStudent({
      fullName: 'Existing Student',
      email: 'existing.student@college.edu',
      studentCode: 'CS2027-02',
      department: 'Computer Science',
      academicYear: '4th Year',
      password: 'StrongPassword#2027',
    })

    expect(res.ok).toBe(false)
    expect(res.alreadyRegistered).toBe(true)
    expect(res.error).toMatch(/already exists/i)
  })

  it('blocks rapid repeat resendVerification calls after a successful or rate-limited resend', async () => {
    mockAuth.resend.mockResolvedValueOnce({ error: null })

    const first = await useAuthStore.getState().resendVerification('resend.student@college.edu')
    expect(first.ok).toBe(true)
    expect(first.cooldownSeconds).toBe(60)

    const second = await useAuthStore.getState().resendVerification('resend.student@college.edu')
    expect(second.ok).toBe(false)
    expect(second.rateLimited).toBe(true)
    expect(mockAuth.resend).toHaveBeenCalledTimes(1)
  })
})
