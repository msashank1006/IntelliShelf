import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { CheckCircle2, KeyRound, LockOpen, Mail, RefreshCw, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/utils/cn'

export interface GoldenKeyOTPProps {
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
 * Coordinates derived directly from `download(1).svg` (`viewBox="0 0 300 100"`):
 * 6 key teeth anchored at `x = 20, 55, 90, 125, 160, 195` (width 14 -> centers 27..202).
 */
const SVG_VIEWBOX_WIDTH = 300
const BASE_TOOTH_START_X = 20
const BASE_TOOTH_WIDTH = 14
const BASE_TOOTH_STEP = 35
const KEY_SHAFT_TOP_Y = 61
const KEY_TOOTH_ROOT_Y = 67

function getToothGeometry(index: number, total: number) {
  if (total === 6) {
    const x = BASE_TOOTH_START_X + index * BASE_TOOTH_STEP
    const centerX = x + BASE_TOOTH_WIDTH / 2
    return { x, centerX, width: BASE_TOOTH_WIDTH }
  }
  const usableSpan = 190
  const step = usableSpan / Math.max(1, total)
  const width = Math.min(14, Math.max(9, step * 0.45))
  const centerX = 27 + index * step
  return { x: centerX - width / 2, centerX, width }
}

function prefersReducedMotionQuery(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Interactive Golden Key OTP verification component built on the `download(1).svg` vector asset.
 * Connects each OTP digit input directly to its corresponding golden key tooth, animating tooth
 * forging on entry, reversal on deletion, shimmer during server checks, shake on errors, and lock
 * rotation strictly upon verified Supabase confirmation.
 */
export function GoldenKeyOTP({
  email,
  codeLength = 6,
  initialCooldownSeconds = 60,
  onVerify,
  onResend,
  onSuccessRedirect,
  onEmailChange,
  allowEmailEdit = false,
}: GoldenKeyOTPProps) {
  const uid = useId().replace(/:/g, '')
  const goldGradientId = `is-golden-key-grad-${uid}`
  const keyShadowId = `is-golden-key-shadow-${uid}`
  const keyClipId = `is-golden-key-clip-${uid}`

  const [digits, setDigits] = useState<string[]>(() => Array.from({ length: codeLength }, () => ''))
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const [phase, setPhase] = useState<KeyPhase>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isExpiredError, setIsExpiredError] = useState(false)
  const [isRateLimitedError, setIsRateLimitedError] = useState(false)
  const [cooldownSec, setCooldownSec] = useState(initialCooldownSeconds)
  const [resending, setResending] = useState(false)

  const inputRefs = useRef<Array<HTMLInputElement | null>>([])
  const redirectTimerRef = useRef<number | null>(null)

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

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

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
    setIsRateLimitedError(false)

    try {
      const res = await onVerify(codeToVerify)
      if (!res.ok) {
        const msg = res.error ?? 'Invalid verification code. Please double-check and try again.'
        setPhase('error')
        setErrorMessage(msg)
        setIsExpiredError(/expired|token.*invalid|otp_expired/i.test(msg))
        setIsRateLimitedError(/rate limit|too many/i.test(msg))
        return
      }

      setPhase('success')
      const delayMs = prefersReducedMotionQuery() ? 220 : 880
      redirectTimerRef.current = window.setTimeout(() => {
        onSuccessRedirect()
      }, delayMs)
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

    // Support multi-digit paste or iOS/Android SMS one-time-code autofill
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
        setPhase('idle')
        setErrorMessage(null)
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
    setIsRateLimitedError(false)
    try {
      const res = await onResend()
      if (!res.ok) {
        const msg = res.error ?? 'Could not resend verification code.'
        setPhase('error')
        setErrorMessage(msg)
        setIsRateLimitedError(/rate limit|too many/i.test(msg))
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

  const keyMotionClass =
    phase === 'verifying'
      ? 'is-key-motion-verifying'
      : phase === 'error'
        ? 'is-key-motion-error'
        : phase === 'success'
          ? 'is-key-motion-success'
          : ''

  return (
    <div className="space-y-5" data-phase={phase}>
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

      {/* Interactive Emerald Academia Golden Key Vault Stage */}
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border px-3 pt-4 pb-3 transition-colors duration-300 sm:px-5 sm:pt-5 sm:pb-4',
          '[--is-key-cutout:#FFFCF5] dark:[--is-key-cutout:#0E2C22]',
          phase === 'success'
            ? 'border-emerald-500/55 bg-emerald-50/90 dark:bg-emerald-950/65'
            : phase === 'error'
              ? 'border-brand-error/50 bg-red-50/75 dark:bg-red-950/25'
              : 'border-[var(--is-border)] bg-gradient-to-b from-[#FFFCF5] via-[#F7EEDD] to-[#EFE2CA] dark:from-[#0B3024] dark:via-[#0E2C22] dark:to-[#081F17]',
        )}
      >
        <div className="mb-3 flex items-center justify-between text-[11px] font-semibold tracking-wider uppercase">
          <span
            className={cn(
              phase === 'success'
                ? 'text-emerald-700 dark:text-emerald-300'
                : phase === 'error'
                  ? 'text-brand-error'
                  : 'text-[#8C621E] dark:text-[#E9C76D]',
            )}
          >
            {phase === 'success'
              ? 'Account Unlocked'
              : phase === 'verifying'
                ? 'Verifying Key...'
                : `Key Teeth Forged: ${filledCount} / ${codeLength}`}
          </span>
          <span className="text-[10px] font-medium tracking-widest text-[var(--is-text-muted)]">
            Emerald Seal
          </span>
        </div>

        {/* Synchronized OTP Boxes + SVG Connector Stage (Aligned to viewBox 0..300) */}
        <div className="mx-auto w-full max-w-[396px]">
          {/* Aligned OTP Boxes Row */}
          <div
            role="group"
            aria-label={`${codeLength}-digit verification code`}
            className="relative h-11 w-full sm:h-12"
          >
            {digits.map((digit, index) => {
              const geom = getToothGeometry(index, codeLength)
              const leftPct = (geom.centerX / SVG_VIEWBOX_WIDTH) * 100
              const isActiveCell = focusedIndex === index

              return (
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
                  style={{ left: `${leftPct}%` }}
                  value={digit}
                  disabled={phase === 'verifying' || phase === 'success'}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  className={cn(
                    'absolute top-0 h-11 w-[10.4%] min-w-[29px] max-w-[42px] -translate-x-1/2 rounded-xl border-2 text-center font-mono text-base font-bold transition-all duration-200 sm:h-12 sm:text-lg',
                    'bg-[#FFFCF5] text-[#172B23] shadow-xs focus:outline-none dark:bg-[#143528] dark:text-[#FFF8DF]',
                    phase === 'success'
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 shadow-[0_0_0_3px_rgba(16,185,129,0.2)] dark:text-emerald-300'
                      : phase === 'error'
                        ? 'border-brand-error bg-brand-error/10 text-brand-error shadow-[0_0_0_2px_rgba(220,38,38,0.16)]'
                        : digit
                          ? 'border-[#C6932B] shadow-[0_2px_8px_rgba(167,120,35,0.22),0_0_0_2px_rgba(233,199,109,0.25)]'
                          : isActiveCell
                            ? 'border-[#D9AD48] shadow-[0_0_0_3px_rgba(217,173,72,0.25)]'
                            : 'border-[#D3C09E] hover:border-[#C6932B] dark:border-[#345044] dark:hover:border-[#D9AD48]',
                  )}
                />
              )
            })}

            {/* Aligned Bow Medallion Indicator at cx=261 (87%) */}
            <div
              aria-hidden="true"
              style={{ left: '87%' }}
              className={cn(
                'pointer-events-none absolute top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-all duration-300 sm:h-9 sm:w-9',
                phase === 'success'
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                  : phase === 'error'
                    ? 'border-brand-error/60 bg-brand-error/10 text-brand-error'
                    : isComplete
                      ? 'border-[#D9AD48] bg-[#FFF2AC]/35 text-[#8C621E] dark:bg-[#D9AD48]/20 dark:text-[#FFF2AC]'
                      : 'border-[#C8B89B]/60 bg-white/40 text-[var(--is-text-muted)] dark:border-[#345044] dark:bg-[#0B281E]/60',
              )}
            >
              {phase === 'success' ? (
                <LockOpen className="h-4 w-4" />
              ) : (
                <KeyRound className={cn('h-3.5 w-3.5', phase === 'verifying' && 'animate-pulse')} />
              )}
            </div>
          </div>

          {/* Interactive Golden Key SVG (Based directly on download(1).svg) */}
          <svg
            viewBox="0 0 300 100"
            width="100%"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label={`Interactive golden verification key with ${filledCount} of ${codeLength} teeth forged`}
            className="block w-full overflow-visible select-none"
          >
            <defs>
              {/* Preserved original vertical metallic gold gradient from download(1).svg */}
              <linearGradient id={goldGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFF2AC" />
                <stop offset="28%" stopColor="#D9AD48" />
                <stop offset="60%" stopColor="#A77823" />
                <stop offset="85%" stopColor="#E9C76D" />
                <stop offset="100%" stopColor="#8C621E" />
              </linearGradient>

              <filter id={keyShadowId} x="-10%" y="-20%" width="125%" height="150%">
                <feDropShadow
                  dx="0"
                  dy="3"
                  stdDeviation="2.4"
                  floodColor={
                    phase === 'success' ? '#10B981' : phase === 'error' ? '#DC2626' : '#52380B'
                  }
                  floodOpacity={phase === 'success' ? '0.45' : phase === 'error' ? '0.35' : '0.32'}
                />
              </filter>

              <clipPath id={keyClipId}>
                <rect x="12" y="61" width="236" height="17" rx="6" />
                <circle cx="261" cy="69" r="24" />
              </clipPath>
            </defs>

            <g className={keyMotionClass} filter={`url(#${keyShadowId})`}>
              {/* 6 Key Teeth & Vertical Connector Guides Aligned 1:1 to OTP Inputs */}
              {digits.map((digit, index) => {
                const { x, centerX, width } = getToothGeometry(index, codeLength)
                const isFilled = Boolean(digit)
                const isFocused = focusedIndex === index
                const numericVal = isFilled ? Number(digit) : 0
                const forgedHeight = 15 + ((numericVal + index) % 3) * 1.5
                const toothY = isFilled ? KEY_TOOTH_ROOT_Y - forgedHeight : 52
                const toothHeight = isFilled ? forgedHeight : 15

                const lineStroke =
                  phase === 'success'
                    ? '#10B981'
                    : phase === 'error'
                      ? '#EF4444'
                      : isFilled
                        ? '#D9AD48'
                        : '#B68B37'

                return (
                  <g key={index} data-tooth-index={index} data-forged={isFilled ? 'true' : 'false'}>
                    {/* Vertical Dashed Guide Line Connecting OTP Input Box -> Tooth */}
                    <path
                      data-connector-index={index}
                      d={`M${centerX} 0 V52`}
                      stroke={lineStroke}
                      strokeWidth={isFilled || isFocused ? '1.6' : '1'}
                      strokeDasharray={isFilled ? 'none' : '3 4'}
                      opacity={
                        phase === 'success' ? 0.85 : isFilled ? 0.88 : isFocused ? 0.55 : 0.2
                      }
                      style={{ transition: 'opacity 220ms ease, stroke 220ms ease' }}
                    />

                    {/* Subtle connection node dots at input base and tooth top */}
                    <circle
                      cx={centerX}
                      cy="3"
                      r={isFilled ? '2.2' : '1.4'}
                      fill={lineStroke}
                      opacity={isFilled ? 0.95 : isFocused ? 0.6 : 0.2}
                      style={{ transition: 'opacity 220ms ease' }}
                    />

                    {/* Key Tooth Forging Upward / Reversing Smoothly on Delete */}
                    <g
                      style={{
                        transformBox: 'fill-box',
                        transformOrigin: 'center bottom',
                        transform: isFilled ? 'scaleY(1)' : 'scaleY(0.4)',
                        opacity: isFilled ? 1 : 0.25,
                        transition:
                          'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 210ms ease',
                      }}
                    >
                      <rect
                        x={x}
                        y={toothY}
                        width={width}
                        height={toothHeight}
                        rx="3"
                        fill={`url(#${goldGradientId})`}
                        stroke={
                          phase === 'error'
                            ? '#DC2626'
                            : phase === 'success'
                              ? '#10B981'
                              : '#A77823'
                        }
                        strokeWidth={isFilled ? '0.9' : '0.4'}
                      />
                      {isFilled ? (
                        <rect
                          x={x + 2.5}
                          y={toothY + 2}
                          width="2.5"
                          height={Math.max(4, toothHeight - 8)}
                          rx="1"
                          fill="#FFF5C4"
                          opacity="0.72"
                        />
                      ) : null}
                    </g>
                  </g>
                )
              })}

              {/* Shaft from download(1).svg */}
              <rect
                x="12"
                y={KEY_SHAFT_TOP_Y}
                width="236"
                height="17"
                rx="6"
                fill={`url(#${goldGradientId})`}
                stroke={phase === 'success' ? '#10B981' : phase === 'error' ? '#DC2626' : '#A77823'}
                strokeWidth="1.2"
              />

              {/* Key Bow from download(1).svg */}
              <circle
                cx="261"
                cy="69"
                r="24"
                fill={`url(#${goldGradientId})`}
                stroke={phase === 'success' ? '#10B981' : phase === 'error' ? '#DC2626' : '#9A7027'}
                strokeWidth="1.2"
              />

              {/* Bow inner shadow accent ring */}
              <circle
                cx="261"
                cy="69"
                r="18"
                fill="none"
                stroke="#FFF2AC"
                strokeWidth="0.9"
                opacity="0.4"
              />

              {/* Key Bow Center Cutout from download(1).svg */}
              <circle
                cx="261"
                cy="69"
                r="11"
                fill="var(--is-key-cutout, #FFFCF5)"
                stroke={phase === 'success' ? '#10B981' : '#987022'}
                strokeWidth="2"
              />

              {/* Original Metallic Shaft Top Highlight from download(1).svg */}
              <path
                d="M19 64 H239"
                stroke="#FFF0B5"
                strokeWidth="2"
                strokeLinecap="round"
                opacity={0.7 + (filledCount / codeLength) * 0.3}
              />

              {/* Subtle bottom shaft reflection */}
              <path
                d="M22 75 H234"
                stroke="#744E13"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.35"
              />

              {/* Clipped Metallic Light Sheen Sweep Across Shaft & Bow */}
              <g clipPath={`url(#${keyClipId})`} pointerEvents="none">
                <rect
                  x="-30"
                  y="42"
                  width="34"
                  height="60"
                  fill="#FFF9DA"
                  opacity={phase === 'verifying' || isComplete || phase === 'success' ? 0.55 : 0}
                  className={
                    phase === 'verifying'
                      ? 'is-key-sheen-active'
                      : isComplete || phase === 'success'
                        ? 'is-key-sheen-once'
                        : ''
                  }
                />
              </g>

              {/* Unlocked Emerald Seal Accent on Blade Tip (strictly post-verification) */}
              {phase === 'success' ? (
                <circle cx="16" cy="69.5" r="4" fill="#34D399" stroke="#ECFDF5" strokeWidth="1.2" />
              ) : null}
            </g>
          </svg>
        </div>
      </div>

      {/* Incorrect / Expired / Rate-Limit Alert */}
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
            ) : isRateLimitedError ? (
              <p>
                Please wait for the resend timer below and check your inbox or spam folder for an
                existing code.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Verified Unlock Status (only shown after true Supabase response) */}
      {phase === 'success' ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Email verified! Unlocking your IntelliShelf portal...</span>
        </div>
      ) : null}

      {/* Primary Action & Cooldown-Protected Resend */}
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
