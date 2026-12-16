import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { CheckCircle2, KeyRound, Mail, RefreshCw, ShieldAlert } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui'
import { cn } from '@/utils/cn'

export interface GoldenKeyOtpVerificationProps {
  email: string
  codeLength?: number
  initialCooldownSeconds?: number
  onVerify: (code: string) => Promise<{ ok: boolean; error?: string }>
  onResend: () => Promise<{ ok: boolean; cooldownSeconds?: number; error?: string }>
  onSuccessRedirect: () => void
  onEmailChange?: (nextEmail: string) => void
  allowEmailEdit?: boolean
}

type KeyPhase = 'idle' | 'verifying' | 'error' | 'success'

/**
 * Original IntelliShelf Golden Key OTP verification experience featuring
 * progressive metallic antique-gold SVG key shaping per entered digit,
 * lock-turn unlock feedback, shake recovery, and real Supabase server OTP verification.
 */
export function GoldenKeyOtpVerification({
  email,
  codeLength = 6,
  initialCooldownSeconds = 60,
  onVerify,
  onResend,
  onSuccessRedirect,
  onEmailChange,
  allowEmailEdit = false,
}: GoldenKeyOtpVerificationProps) {
  const prefersReducedMotion = useReducedMotion()
  const [digits, setDigits] = useState<string[]>(() => Array.from({ length: codeLength }, () => ''))
  const [phase, setPhase] = useState<KeyPhase>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isExpiredError, setIsExpiredError] = useState(false)
  const [cooldownSec, setCooldownSec] = useState(initialCooldownSeconds)
  const [resending, setResending] = useState(false)
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])

  const filledCount = digits.filter(Boolean).length
  const fullCode = digits.join('')
  const isComplete = filledCount === codeLength

  useEffect(() => {
    if (cooldownSec <= 0) return
    const timer = window.setInterval(() => {
      setCooldownSec((s) => Math.max(0, s - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldownSec])

  const submitVerification = async (codeToVerify: string) => {
    if (!email.trim()) {
      setPhase('error')
      setErrorMessage('Enter the academic email address associated with your verification code.')
      return
    }
    if (codeToVerify.length !== codeLength) return

    setPhase('verifying')
    setErrorMessage(null)
    setIsExpiredError(false)

    try {
      const res = await onVerify(codeToVerify)
      if (!res.ok) {
        const msg = res.error ?? 'Invalid verification code. Please double-check and try again.'
        setPhase('error')
        setErrorMessage(msg)
        setIsExpiredError(/expired|token.*invalid|otp_expired/i.test(msg))
        return
      }

      setPhase('success')
      window.setTimeout(
        () => {
          onSuccessRedirect()
        },
        prefersReducedMotion ? 250 : 900,
      )
    } catch (err) {
      setPhase('error')
      setErrorMessage(
        err instanceof Error ? err.message : 'Network error while verifying code. Please retry.',
      )
    }
  }

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '')
    if (!cleaned) {
      setDigits((prev) => prev.map((d, i) => (i === index ? '' : d)))
      if (phase === 'error') {
        setPhase('idle')
        setErrorMessage(null)
      }
      return
    }

    // Handle multi-character input or mobile autofill
    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, codeLength).split('')
      const next = Array.from({ length: codeLength }, (_, i) => chars[i] ?? digits[i] ?? '')
      setDigits(next)
      setPhase('idle')
      setErrorMessage(null)
      const nextFocus = Math.min(codeLength - 1, chars.length)
      inputRefs.current[nextFocus]?.focus()
      if (next.every(Boolean)) {
        void submitVerification(next.join(''))
      }
      return
    }

    const next = digits.map((d, i) => (i === index ? cleaned : d))
    setDigits(next)
    setPhase('idle')
    setErrorMessage(null)

    if (index < codeLength - 1) {
      inputRefs.current[index + 1]?.focus()
    }
    if (next.every(Boolean)) {
      void submitVerification(next.join(''))
    }
  }

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        event.preventDefault()
        setDigits((prev) => prev.map((d, i) => (i === index ? '' : d)))
        setPhase('idle')
        setErrorMessage(null)
      } else if (index > 0) {
        event.preventDefault()
        inputRefs.current[index - 1]?.focus()
        setDigits((prev) => prev.map((d, i) => (i === index - 1 ? '' : d)))
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      inputRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < codeLength - 1) {
      event.preventDefault()
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, codeLength)
    if (!pasted) return
    const next = Array.from({ length: codeLength }, (_, i) => pasted[i] ?? '')
    setDigits(next)
    setPhase('idle')
    setErrorMessage(null)
    const focusIdx = Math.min(codeLength - 1, pasted.length)
    inputRefs.current[focusIdx]?.focus()
    if (next.every(Boolean)) {
      void submitVerification(next.join(''))
    }
  }

  const handleResend = async () => {
    if (cooldownSec > 0 || resending || !email.trim()) return
    setResending(true)
    setErrorMessage(null)
    setIsExpiredError(false)
    try {
      const res = await onResend()
      if (!res.ok) {
        setPhase('error')
        setErrorMessage(res.error ?? 'Could not resend verification code.')
        if (res.cooldownSeconds && res.cooldownSeconds > 0) {
          setCooldownSec(res.cooldownSeconds)
        }
      } else {
        setDigits(Array.from({ length: codeLength }, () => ''))
        setPhase('idle')
        setCooldownSec(res.cooldownSeconds ?? 60)
        inputRefs.current[0]?.focus()
      }
    } finally {
      setResending(false)
    }
  }

  // Deterministic tooth notch heights shaped by entered digits
  const teethMetrics = digits.map((digit, idx) => {
    const val = digit ? Number(digit) : -1
    const active = val >= 0
    const height = active ? 9 + ((val + idx) % 4) * 3.5 : 4
    return { active, height, x: 146 + idx * 16 }
  })

  return (
    <div className="space-y-6">
      {/* Realistic Metallic Antique-Gold Key + Keyhole Cylinder */}
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border px-4 py-5 transition-colors duration-300',
          phase === 'success'
            ? 'border-emerald-500/50 bg-emerald-950/20 dark:bg-emerald-950/40'
            : phase === 'error'
              ? 'border-brand-error/50 bg-brand-error/5'
              : 'border-[var(--is-border)] bg-gradient-to-br from-[#0B3528] via-[#103E30] to-[#08261D]',
        )}
      >
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-[#E1B86A] uppercase">
          <span>
            {phase === 'success'
              ? 'Account Unlocked'
              : phase === 'verifying'
                ? 'Forging & Verifying Key...'
                : `Key Teeth Forged: ${filledCount} / ${codeLength}`}
          </span>
          <span>Emerald Seal</span>
        </div>

        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : phase === 'error'
                ? { x: [0, -8, 8, -6, 6, -3, 3, 0] }
                : phase === 'verifying'
                  ? { x: [0, 12, 8] }
                  : phase === 'success'
                    ? { x: 16, scale: 1.03 }
                    : { x: 0, scale: 1 }
          }
          transition={{ duration: phase === 'error' ? 0.42 : 0.45, ease: 'easeOut' }}
          className="mt-3 flex items-center justify-center"
        >
          <svg
            viewBox="0 0 320 96"
            className="h-24 w-full max-w-[320px] drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)]"
            role="img"
            aria-label={`Antique gold verification key with ${filledCount} of ${codeLength} notches forged`}
          >
            <defs>
              <linearGradient id="is-gold-metal" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFF4CC" />
                <stop offset="28%" stopColor="#E6BD6A" />
                <stop offset="62%" stopColor="#C49134" />
                <stop offset="100%" stopColor="#7C5616" />
              </linearGradient>
              <linearGradient id="is-gold-sheen" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#D4A64F" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#4D3309" stopOpacity="0.7" />
              </linearGradient>
              <linearGradient id="is-emerald-gem" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="50%" stopColor="#059669" />
                <stop offset="100%" stopColor="#064E3B" />
              </linearGradient>
            </defs>

            {/* Ornate Antique Gold Key Bow */}
            <circle
              cx="54"
              cy="48"
              r="30"
              fill="url(#is-gold-metal)"
              stroke="#FFF2C6"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <circle
              cx="54"
              cy="48"
              r="19"
              fill="#0B3528"
              stroke="url(#is-gold-metal)"
              strokeWidth="2.5"
            />
            <circle
              cx="54"
              cy="48"
              r="11"
              fill={phase === 'success' ? '#34D399' : 'url(#is-emerald-gem)'}
              opacity={0.35 + (filledCount / codeLength) * 0.65}
            />
            <path d="M54 38 L61 48 L54 58 L47 48 Z" fill="#FFF4CC" opacity="0.75" />

            {/* Collar Rings */}
            <rect x="83" y="39" width="7" height="18" rx="3" fill="url(#is-gold-metal)" />
            <rect x="92" y="41" width="5" height="14" rx="2.5" fill="url(#is-gold-sheen)" />

            {/* Main Cylindrical Shaft */}
            <rect x="96" y="43" width="162" height="10" rx="5" fill="url(#is-gold-metal)" />
            <rect
              x="98"
              y="44.5"
              width="156"
              height="3"
              rx="1.5"
              fill="#FFF8DF"
              opacity={0.35 + (filledCount / codeLength) * 0.5}
            />

            {/* Progressive Key Teeth Shaped by Each Entered Digit */}
            {teethMetrics.map((tooth, idx) => (
              <g key={idx}>
                <rect
                  x={tooth.x}
                  y="52"
                  width="11"
                  height={tooth.height}
                  rx="2.5"
                  fill={tooth.active ? 'url(#is-gold-metal)' : '#37584B'}
                  opacity={tooth.active ? 1 : 0.45}
                  style={{ transition: 'height 220ms ease, opacity 220ms ease' }}
                />
                {tooth.active ? (
                  <rect
                    x={tooth.x + 2}
                    y="53"
                    width="3"
                    height={Math.max(3, tooth.height - 4)}
                    rx="1"
                    fill="#FFF6D6"
                    opacity="0.55"
                  />
                ) : null}
              </g>
            ))}

            {/* Lock Escutcheon Target on Right */}
            <g transform="translate(274, 24)">
              <rect
                x="0"
                y="0"
                width="36"
                height="48"
                rx="10"
                fill={phase === 'success' ? '#065F46' : '#09261D'}
                stroke={phase === 'success' ? '#34D399' : phase === 'error' ? '#EF4444' : '#D4A64F'}
                strokeWidth="2"
              />
              <motion.g
                animate={
                  !prefersReducedMotion && phase === 'success' ? { rotate: 90 } : { rotate: 0 }
                }
                style={{ originX: '18px', originY: '21px' }}
                transition={{ duration: 0.35 }}
              >
                <circle cx="18" cy="20" r="6" fill={phase === 'success' ? '#34D399' : '#D4A64F'} />
                <path
                  d="M15 24 L21 24 L22 36 L14 36 Z"
                  fill={phase === 'success' ? '#34D399' : '#D4A64F'}
                />
              </motion.g>
            </g>
          </svg>
        </motion.div>
      </div>

      {/* Email Display or Edit */}
      <div className="space-y-2 text-center">
        <p className="text-xs text-[var(--is-text-muted)]">
          Enter the {codeLength}-digit verification code dispatched to:
        </p>
        {allowEmailEdit && onEmailChange ? (
          <div className="mx-auto flex max-w-xs items-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-1.5">
            <Mail className="h-3.5 w-3.5 shrink-0 text-brand-teal" aria-hidden="true" />
            <input
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="student@university.edu"
              aria-label="Verification email address"
              className="w-full bg-transparent text-xs font-medium text-[var(--is-text)] focus:outline-none"
            />
          </div>
        ) : (
          <p className="font-mono text-xs font-semibold text-[var(--is-text)]">{email}</p>
        )}
      </div>

      {/* Individual Numeric OTP Digit Boxes */}
      <div
        role="group"
        aria-label={`${codeLength}-digit verification code`}
        className="flex justify-center gap-2 sm:gap-2.5"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={codeLength}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Verification digit ${index + 1} of ${codeLength}`}
            value={digit}
            disabled={phase === 'verifying' || phase === 'success'}
            onChange={(e) => handleDigitChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className={cn(
              'h-12 w-10 rounded-xl border-2 text-center font-mono text-lg font-bold transition-all sm:h-14 sm:w-12 sm:text-xl',
              'bg-[var(--is-surface)] text-[var(--is-text)] focus:outline-none',
              phase === 'success'
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : phase === 'error'
                  ? 'border-brand-error bg-brand-error/10 text-brand-error'
                  : digit
                    ? 'border-[#D4A64F] shadow-[0_0_0_3px_rgba(212,166,79,0.18)]'
                    : 'border-[var(--is-border-strong)] focus:border-[#D4A64F] focus:shadow-[0_0_0_3px_rgba(212,166,79,0.2)]',
            )}
          />
        ))}
      </div>

      {phase === 'error' && errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-brand-error/35 bg-brand-error/10 p-3 text-xs text-brand-error"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">{errorMessage}</p>
            {isExpiredError ? (
              <p>Your previous OTP expired. Request a fresh verification code below to continue.</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {phase === 'success' ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Email verified! Unlocking your IntelliShelf portal...</span>
        </div>
      ) : null}

      <div className="space-y-2.5">
        <Button
          type="button"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={!isComplete || phase === 'verifying' || phase === 'success'}
          onClick={() => void submitVerification(fullCode)}
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>
            {phase === 'verifying'
              ? 'Verifying Key...'
              : phase === 'success'
                ? 'Verified'
                : 'Verify & Unlock Account'}
          </span>
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={cooldownSec > 0 || resending || phase === 'success'}
            onClick={() => void handleResend()}
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5', resending && 'animate-spin')}
              aria-hidden="true"
            />
            <span>
              {resending
                ? 'Sending...'
                : cooldownSec > 0
                  ? `Resend code in ${cooldownSec}s`
                  : 'Resend Verification Code'}
            </span>
          </Button>
          <span className="text-[11px] text-[var(--is-text-muted)]">
            Email link confirmation is also supported
          </span>
        </div>
      </div>
    </div>
  )
}
