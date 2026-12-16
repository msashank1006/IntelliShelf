import { describe, expect, it } from 'vitest'
import { formatSupabaseAuthError } from './authErrors'

describe('formatSupabaseAuthError', () => {
  it('translates email rate-limit errors into friendly guidance with cooldown', () => {
    const res = formatSupabaseAuthError('email rate limit exceeded')
    expect(res.isRateLimited).toBe(true)
    expect(res.suggestedCooldownSeconds).toBe(180)
    expect(res.message).toMatch(/Too many verification emails were sent recently/i)
    expect(res.message).not.toMatch(/over_email_send_rate_limit/i)
  })

  it('extracts explicit Supabase retry-after duration when provided', () => {
    const res = formatSupabaseAuthError(
      'For security purposes, you can only request this after 95 seconds.',
    )
    expect(res.isRateLimited).toBe(true)
    expect(res.suggestedCooldownSeconds).toBe(95)
  })

  it('flags unverified existing accounts clearly for recovery', () => {
    const res = formatSupabaseAuthError('Email not confirmed')
    expect(res.isUnverifiedAccount).toBe(true)
    expect(res.isAlreadyRegistered).toBe(true)
    expect(res.message).toMatch(/not verified yet/i)
  })

  it('detects already registered accounts cleanly', () => {
    const res = formatSupabaseAuthError('User already registered')
    expect(res.isAlreadyRegistered).toBe(true)
    expect(res.isRateLimited).toBe(false)
    expect(res.message).toMatch(/already exists/i)
  })

  it('detects expired or invalid OTP codes', () => {
    const res = formatSupabaseAuthError('Token has expired or is invalid')
    expect(res.isExpiredOrInvalidOtp).toBe(true)
    expect(res.message).toMatch(/invalid or has expired/i)
  })
})
