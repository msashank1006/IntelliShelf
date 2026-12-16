export interface FormattedAuthError {
  message: string
  isRateLimited: boolean
  isUnverifiedAccount: boolean
  isAlreadyRegistered: boolean
  isExpiredOrInvalidOtp: boolean
  suggestedCooldownSeconds: number
}

/**
 * Translates raw Supabase Auth error messages/codes into clear, student-friendly guidance
 * without exposing raw rate-limit internals or bypassing verification controls.
 */
export function formatSupabaseAuthError(rawError: string | undefined | null): FormattedAuthError {
  const text = (rawError ?? '').trim()
  const lower = text.toLowerCase()

  if (
    lower.includes('email rate limit') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('for security purposes, you can only request this after')
  ) {
    const secMatch = text.match(/after\s+(\d+)\s+seconds?/i)
    const cooldown = secMatch ? Math.max(60, Number(secMatch[1])) : 180
    return {
      message:
        'Too many verification emails were sent recently. Please wait a couple of minutes and check your inbox (and spam folder) for an existing code before requesting another email.',
      isRateLimited: true,
      isUnverifiedAccount: false,
      isAlreadyRegistered: false,
      isExpiredOrInvalidOtp: false,
      suggestedCooldownSeconds: cooldown,
    }
  }

  if (lower.includes('email not confirmed') || lower.includes('email_not_confirmed')) {
    return {
      message:
        'Your account is already created, but your college email is not verified yet. Enter your 6-digit verification code or resend a fresh link below.',
      isRateLimited: false,
      isUnverifiedAccount: true,
      isAlreadyRegistered: true,
      isExpiredOrInvalidOtp: false,
      suggestedCooldownSeconds: 0,
    }
  }

  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered') ||
    lower.includes('already exists')
  ) {
    return {
      message:
        'An account with this college email already exists. Sign in with your password, or verify your email if you have not confirmed it yet.',
      isRateLimited: false,
      isUnverifiedAccount: false,
      isAlreadyRegistered: true,
      isExpiredOrInvalidOtp: false,
      suggestedCooldownSeconds: 0,
    }
  }

  if (
    lower.includes('expired') ||
    lower.includes('otp_expired') ||
    lower.includes('token has expired') ||
    lower.includes('invalid token') ||
    lower.includes('token is invalid')
  ) {
    return {
      message:
        'This verification code is invalid or has expired. Double-check the 6-digit code from your latest email or request a new code.',
      isRateLimited: false,
      isUnverifiedAccount: false,
      isAlreadyRegistered: false,
      isExpiredOrInvalidOtp: true,
      suggestedCooldownSeconds: 0,
    }
  }

  if (lower.includes('invalid login credentials')) {
    return {
      message: 'Incorrect college email or password. Please verify your credentials and try again.',
      isRateLimited: false,
      isUnverifiedAccount: false,
      isAlreadyRegistered: false,
      isExpiredOrInvalidOtp: false,
      suggestedCooldownSeconds: 0,
    }
  }

  return {
    message: text || 'Authentication request could not be completed. Please try again.',
    isRateLimited: false,
    isUnverifiedAccount: false,
    isAlreadyRegistered: false,
    isExpiredOrInvalidOtp: false,
    suggestedCooldownSeconds: 0,
  }
}
