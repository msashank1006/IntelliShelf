import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { GoldenKeyOtpVerification } from '@/components/auth/GoldenKeyOtpVerification'
import { Container } from '@/components/layout'
import { Badge, BrandMark, Button, Card, Input, Select } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { ALL_SUBJECTS } from '@/data/books'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { BookDifficulty, SubjectCategory } from '@/types/library'

const loginSchema = z.object({
  identifier: z.string().email('Enter a valid college email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
})

type LoginFormValues = z.infer<typeof loginSchema>

/**
 * Page 8 — Student Login ONLY (strictly separated from Library Staff authentication).
 */
export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const supabaseReady = isSupabaseConfigured()
  const signInWithPassword = useAuthStore((state) => state.signInWithPassword)
  const signOut = useAuthStore((state) => state.signOut)
  const authLoading = useAuthStore((state) => state.loading)
  const authSession = useAuthStore((state) => state.session)
  const authRole = useAuthStore((state) => state.role)
  const authInitialized = useAuthStore((state) => state.initialized)
  const signingOut = useAuthStore((state) => state.signingOut)
  const setDemoRole = useLibraryStore((state) => state.setDemoRole)
  const pushToast = useToastStore((state) => state.push)
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)

  const redirectTo = (location.state as { from?: string } | null)?.from

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  if (supabaseReady && authInitialized && authSession && !signingOut) {
    const destination =
      authRole === 'librarian'
        ? '/admin/dashboard'
        : redirectTo && !redirectTo.startsWith('/admin')
          ? redirectTo
          : '/student/dashboard'
    return <Navigate to={destination} replace />
  }

  const onSubmit = async (data: LoginFormValues) => {
    setFormError(null)
    setUnverifiedEmail(null)
    if (!supabaseReady) {
      pushToast({
        title: 'Supabase environment not configured',
        description:
          'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local for live student sign-in.',
        tone: 'info',
      })
      return
    }

    const res = await signInWithPassword({
      email: data.identifier,
      password: data.password,
    })

    if (!res.ok) {
      setFormError(res.error ?? 'Unable to verify student credentials.')
      if (res.unverified) {
        setUnverifiedEmail(data.identifier.trim())
      }
      pushToast({
        title: res.unverified ? 'Email verification pending' : 'Sign in failed',
        description: res.error ?? 'Check your college email and password.',
        tone: res.unverified ? 'warning' : 'error',
      })
      return
    }

    if (res.role === 'librarian') {
      await signOut()
      const msg =
        'Library staff accounts must sign in through the dedicated Library Staff Portal (/admin/login).'
      setFormError(msg)
      pushToast({
        title: 'Use Staff Portal',
        description: msg,
        tone: 'warning',
      })
      return
    }

    pushToast({
      title: 'Signed in successfully',
      description: 'Welcome back to your IntelliShelf student portal.',
      tone: 'success',
    })

    const target =
      redirectTo && !redirectTo.startsWith('/admin') ? redirectTo : '/student/dashboard'
    navigate(target, { replace: true })
  }

  return (
    <Container size="md" className="py-10">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <BrandMark />
          <div className="pt-1">
            <Badge variant={supabaseReady ? 'teal' : 'warning'}>
              {supabaseReady ? 'Supabase Auth Active · Student Portal' : 'Student Preview Mode'}
            </Badge>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[var(--is-text)]">
            Student Sign In
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Sign in with your college email and password to access your books, due dates, and 3D
            shelf routes.
          </p>
        </div>

        <Card className="space-y-5">
          {formError ? (
            <div
              role="alert"
              className="space-y-2 rounded-xl border border-brand-error/30 bg-brand-error/10 px-3.5 py-2.5 text-xs font-medium text-brand-error"
            >
              <p>{formError}</p>
              {unverifiedEmail ? (
                <Link
                  to={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                  state={{ email: unverifiedEmail }}
                  className="inline-flex items-center gap-1 font-semibold text-brand-blue underline dark:text-[#E1B86A]"
                >
                  <span>Verify existing unverified account</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Input
                label="College Email"
                type="email"
                placeholder="student@college.edu"
                autoComplete="email"
                {...register('identifier')}
              />
              {errors.identifier ? (
                <p className="mt-1 text-xs text-brand-error">{errors.identifier.message}</p>
              ) : null}
            </div>

            <div>
              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 characters"
                  autoComplete="current-password"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-8 right-2.5 cursor-pointer rounded-md p-1 text-[var(--is-text-muted)] hover:text-[var(--is-text)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p className="mt-1 text-xs text-brand-error">{errors.password.message}</p>
              ) : null}
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[var(--is-text-secondary)]">
                <input type="checkbox" {...register('rememberMe')} className="rounded" />
                <span>Keep session active</span>
              </label>
              <Link
                to="/forgot-password"
                className="font-medium text-brand-blue hover:underline dark:text-[#E1B86A]"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={authLoading}
              className="w-full"
            >
              {authLoading ? 'Signing in...' : supabaseReady ? 'Sign In' : 'Validate Sign-In Form'}
            </Button>
          </form>

          {!supabaseReady ? (
            <div className="space-y-2.5 border-t border-[var(--is-border)] pt-4">
              <p className="text-center text-xs font-medium text-[var(--is-text-muted)]">
                Local Preview Mode
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  setDemoRole('student')
                  navigate('/student/dashboard')
                }}
              >
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Student Demo Dashboard</span>
              </Button>
            </div>
          ) : null}
        </Card>

        <p className="text-center text-sm text-[var(--is-text-muted)]">
          New student?{' '}
          <Link
            to="/signup"
            className="font-medium text-brand-blue hover:underline dark:text-[#E1B86A]"
          >
            Create student account
          </Link>
        </p>
      </div>
    </Container>
  )
}

/**
 * Dedicated Library Staff / Librarian Login Page (`/admin/login`).
 * Validates actual Supabase librarian role and rejects student accounts.
 */
export function StaffLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const supabaseReady = isSupabaseConfigured()
  const signInStaffWithPassword = useAuthStore((state) => state.signInStaffWithPassword)
  const authLoading = useAuthStore((state) => state.loading)
  const authSession = useAuthStore((state) => state.session)
  const authRole = useAuthStore((state) => state.role)
  const authInitialized = useAuthStore((state) => state.initialized)
  const signingOut = useAuthStore((state) => state.signingOut)
  const setDemoRole = useLibraryStore((state) => state.setDemoRole)
  const pushToast = useToastStore((state) => state.push)

  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [showProvisionHelp, setShowProvisionHelp] = useState(false)

  const redirectTo = (location.state as { from?: string } | null)?.from

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  if (supabaseReady && authInitialized && authSession && !signingOut) {
    if (authRole === 'librarian') {
      const destination =
        redirectTo && redirectTo.startsWith('/admin') ? redirectTo : '/admin/dashboard'
      return <Navigate to={destination} replace />
    }
    return <Navigate to="/student/dashboard" replace />
  }

  const onSubmit = async (data: LoginFormValues) => {
    setFormError(null)
    if (!supabaseReady) {
      pushToast({
        title: 'Supabase Auth not configured',
        description: 'Configure .env.local to authenticate staff accounts.',
        tone: 'info',
      })
      return
    }

    const res = await signInStaffWithPassword({
      email: data.identifier,
      password: data.password,
    })

    if (!res.ok) {
      setFormError(res.error ?? 'Staff authentication failed.')
      pushToast({
        title: 'Staff access denied',
        description: res.error ?? 'Check your authorized librarian credentials.',
        tone: 'error',
      })
      return
    }

    pushToast({
      title: 'Staff session verified',
      description: 'Welcome to the IntelliShelf Library Staff Portal.',
      tone: 'success',
    })

    const target = redirectTo && redirectTo.startsWith('/admin') ? redirectTo : '/admin/dashboard'
    navigate(target, { replace: true })
  }

  return (
    <Container size="md" className="py-10">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4A64F]/40 bg-[#0B3528] text-[#E1B86A] shadow-[var(--is-shadow-md)]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <Badge variant="teal">Authorized Library Staff Only</Badge>
          <h1 className="mt-1 font-display text-2xl font-bold text-[var(--is-text)]">
            Library Staff Portal Sign In
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Dedicated operational portal for college librarians and circulation attendants. Student
            accounts are not permitted here.
          </p>
        </div>

        <Card className="space-y-5 border-[#0B3528]/25 dark:border-[#345044]">
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-brand-error/30 bg-brand-error/10 px-3.5 py-2.5 text-xs font-medium text-brand-error"
            >
              {formError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Input
                label="Staff Email"
                type="email"
                placeholder="librarian@college.edu"
                autoComplete="email"
                {...register('identifier')}
              />
              {errors.identifier ? (
                <p className="mt-1 text-xs text-brand-error">{errors.identifier.message}</p>
              ) : null}
            </div>

            <div>
              <div className="relative">
                <Input
                  label="Staff Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 characters"
                  autoComplete="current-password"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-8 right-2.5 cursor-pointer rounded-md p-1 text-[var(--is-text-muted)] hover:text-[var(--is-text)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password ? (
                <p className="mt-1 text-xs text-brand-error">{errors.password.message}</p>
              ) : null}
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-[var(--is-text-muted)]">
                <Lock className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                <span>PostgreSQL Role Verified</span>
              </span>
              <Link
                to="/forgot-password"
                className="font-medium text-brand-blue hover:underline dark:text-[#E1B86A]"
              >
                Recover staff access
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={authLoading}
              className="w-full"
            >
              {authLoading ? 'Verifying Staff Role...' : 'Sign In to Staff Portal'}
            </Button>
          </form>

          {!supabaseReady ? (
            <div className="border-t border-[var(--is-border)] pt-4">
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setDemoRole('librarian')
                  navigate('/admin/dashboard')
                }}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                <span>Open Staff Demo Dashboard</span>
              </Button>
            </div>
          ) : null}

          <div className="border-t border-[var(--is-border)] pt-3">
            <button
              type="button"
              onClick={() => setShowProvisionHelp((p) => !p)}
              aria-expanded={showProvisionHelp}
              className="flex w-full cursor-pointer items-center justify-between text-left text-xs font-semibold text-[var(--is-text-secondary)] hover:text-[var(--is-text)]"
            >
              <span>First-admin provisioning instructions</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showProvisionHelp ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {showProvisionHelp ? (
              <div className="mt-2.5 space-y-1.5 rounded-xl bg-[var(--is-surface-muted)] p-3 text-[11px] leading-relaxed text-[var(--is-text-muted)]">
                <p>
                  Public self-registration is disabled for staff accounts. To provision your first
                  administrator:
                </p>
                <ol className="list-decimal space-y-1 pl-4">
                  <li>Create the staff user in Supabase Auth (Dashboard → Authentication).</li>
                  <li>
                    Assign <code className="font-mono">role = &apos;librarian&apos;</code> in{' '}
                    <code className="font-mono">public.user_roles</code> and insert their{' '}
                    <code className="font-mono">staff_code</code> into{' '}
                    <code className="font-mono">public.librarian_profiles</code> via SQL Editor.
                  </li>
                  <li>
                    Promote additional staff securely using the{' '}
                    <code className="font-mono">admin-provision-librarian</code> Edge Function.
                  </li>
                </ol>
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </Container>
  )
}

const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid academic email address'),
    studentId: z.string().min(4, 'Student ID is required'),
    department: z.string().min(2, 'Select a department'),
    academicYear: z.string().min(2, 'Select an academic year'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your password'),
    termsAccepted: z.boolean().refine((v) => v === true, 'You must accept library terms'),
  })
  .refine((vals) => vals.password === vals.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

type RegisterFormValues = z.infer<typeof registerSchema>

const REG_DRAFT_STORAGE_KEY = 'intellishelf_reg_draft_v1'

function readRegistrationDraft(): Partial<RegisterFormValues> {
  if (typeof window === 'undefined') {
    return { department: 'Computer Science & Engineering', academicYear: '2nd Year' }
  }
  try {
    const raw = window.sessionStorage.getItem(REG_DRAFT_STORAGE_KEY)
    if (!raw) return { department: 'Computer Science & Engineering', academicYear: '2nd Year' }
    const parsed = JSON.parse(raw) as Partial<RegisterFormValues>
    return {
      fullName: parsed.fullName ?? '',
      email: parsed.email ?? '',
      studentId: parsed.studentId ?? '',
      department: parsed.department ?? 'Computer Science & Engineering',
      academicYear: parsed.academicYear ?? '2nd Year',
    }
  } catch {
    return { department: 'Computer Science & Engineering', academicYear: '2nd Year' }
  }
}

function saveRegistrationDraft(
  data: Pick<
    RegisterFormValues,
    'fullName' | 'email' | 'studentId' | 'department' | 'academicYear'
  >,
) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(
      REG_DRAFT_STORAGE_KEY,
      JSON.stringify({
        fullName: data.fullName,
        email: data.email,
        studentId: data.studentId,
        department: data.department,
        academicYear: data.academicYear,
      }),
    )
  } catch {
    // Ignore storage write failures
  }
}

function clearRegistrationDraft() {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(REG_DRAFT_STORAGE_KEY)
  } catch {
    // Ignore storage clear failures
  }
}

/**
 * Page 9 — Student registration interface with Zod validation, duplicate-submission prevention,
 * rate-limit cooldown handling, preserved draft details on errors, and unverified account recovery.
 */
export function RegisterPage() {
  const navigate = useNavigate()
  const supabaseReady = isSupabaseConfigured()
  const signUpStudent = useAuthStore((state) => state.signUpStudent)
  const getEmailCooldownSeconds = useAuthStore((state) => state.getEmailCooldownSeconds)
  const authLoading = useAuthStore((state) => state.loading)
  const authSession = useAuthStore((state) => state.session)
  const authRole = useAuthStore((state) => state.role)
  const authInitialized = useAuthStore((state) => state.initialized)
  const signingOut = useAuthStore((state) => state.signingOut)
  const pushToast = useToastStore((state) => state.push)

  const [formError, setFormError] = useState<string | null>(null)
  const [recoveryEmail, setRecoveryEmail] = useState<string | null>(null)
  const [recoveryKind, setRecoveryKind] = useState<'rate-limit' | 'already-registered' | null>(null)
  const [signupCooldown, setSignupCooldown] = useState<number>(() => {
    const draftEmail = readRegistrationDraft().email ?? ''
    return draftEmail ? getEmailCooldownSeconds(draftEmail, 'signup') : 0
  })

  useEffect(() => {
    if (signupCooldown <= 0) return
    const timer = window.setInterval(() => {
      setSignupCooldown((s) => Math.max(0, s - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [signupCooldown])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: readRegistrationDraft(),
  })

  if (supabaseReady && authInitialized && authSession && !signingOut) {
    return (
      <Navigate to={authRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard'} replace />
    )
  }

  const onSubmit = async (data: RegisterFormValues) => {
    if (authLoading || isSubmitting || signupCooldown > 0) return
    setFormError(null)
    setRecoveryEmail(null)
    setRecoveryKind(null)
    // Preserve non-sensitive student details cleanly in case request fails or user visits recovery
    saveRegistrationDraft(data)

    if (!supabaseReady) {
      pushToast({
        title: 'Registration validated (Preview Mode)',
        description:
          'Configure .env.local to register real Supabase Auth accounts. Opening verification preview.',
        tone: 'info',
      })
      navigate(`/verify-email?email=${encodeURIComponent(data.email.trim())}`)
      return
    }

    const res = await signUpStudent({
      fullName: data.fullName,
      email: data.email,
      studentCode: data.studentId,
      department: data.department,
      academicYear: data.academicYear,
      password: data.password,
    })

    if (!res.ok) {
      setFormError(res.error ?? 'Could not create student account.')
      setRecoveryEmail(data.email.trim())
      if (res.rateLimited) {
        setRecoveryKind('rate-limit')
        setSignupCooldown(res.cooldownSeconds ?? 180)
      } else if (res.alreadyRegistered) {
        setRecoveryKind('already-registered')
      }
      return
    }

    clearRegistrationDraft()

    if (res.requiresVerification) {
      pushToast({
        title: 'Verification code sent',
        description: `Enter the 6-digit code sent to ${data.email.trim()}.`,
        tone: 'success',
      })
      navigate(`/verify-email?email=${encodeURIComponent(data.email.trim())}`, {
        state: { email: data.email.trim() },
      })
      return
    }

    pushToast({
      title: 'Account created',
      description: 'Complete your study preferences below.',
      tone: 'success',
    })
    navigate('/onboarding')
  }

  return (
    <Container size="md" className="py-10">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="space-y-2 text-center">
          <Badge variant={supabaseReady ? 'teal' : 'blue'}>Student Registration</Badge>
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">
            Create Your IntelliShelf Student Account
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Register with your college email. Standard student borrowing privileges are provisioned
            automatically after email verification.
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {formError ? (
              <div
                role="alert"
                className="space-y-2.5 rounded-xl border border-brand-error/30 bg-brand-error/10 px-3.5 py-3 text-xs font-medium text-brand-error"
              >
                <p>{formError}</p>
                {recoveryEmail && recoveryKind ? (
                  <div className="flex flex-wrap gap-3 pt-0.5">
                    <Link
                      to={`/verify-email?email=${encodeURIComponent(recoveryEmail)}`}
                      state={{ email: recoveryEmail }}
                      className="inline-flex items-center gap-1 font-semibold text-brand-blue underline dark:text-[#E1B86A]"
                    >
                      <span>Enter verification code</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {recoveryKind === 'already-registered' ? (
                      <Link
                        to="/login"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--is-text)] underline"
                      >
                        <span>Sign in instead</span>
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Input label="Full Name" placeholder="Aarav Mehta" {...register('fullName')} />
                {errors.fullName ? (
                  <p className="mt-1 text-xs text-brand-error">{errors.fullName.message}</p>
                ) : null}
              </div>
              <div>
                <Input label="Student ID" placeholder="CS2026-014" {...register('studentId')} />
                {errors.studentId ? (
                  <p className="mt-1 text-xs text-brand-error">{errors.studentId.message}</p>
                ) : null}
              </div>
            </div>

            <div>
              <Input
                label="Academic Email"
                type="email"
                placeholder="student@university.edu"
                {...register('email')}
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-brand-error">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Department" {...register('department')}>
                <option value="Computer Science & Engineering">
                  Computer Science & Engineering
                </option>
                <option value="Artificial Intelligence & Data Science">AI & Data Science</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics & Communication">Electronics & Communication</option>
              </Select>
              <Select label="Academic Year" {...register('academicYear')}>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Input label="Password" type="password" {...register('password')} />
                {errors.password ? (
                  <p className="mt-1 text-xs text-brand-error">{errors.password.message}</p>
                ) : null}
              </div>
              <div>
                <Input label="Confirm Password" type="password" {...register('confirmPassword')} />
                {errors.confirmPassword ? (
                  <p className="mt-1 text-xs text-brand-error">{errors.confirmPassword.message}</p>
                ) : null}
              </div>
            </div>

            <div>
              <label className="inline-flex items-start gap-2 text-xs text-[var(--is-text-secondary)]">
                <input type="checkbox" {...register('termsAccepted')} className="mt-0.5 rounded" />
                <span>
                  I accept library borrowing policies and understand my account will be provisioned
                  with standard student access.
                </span>
              </label>
              {errors.termsAccepted ? (
                <p className="mt-1 text-xs text-brand-error">{errors.termsAccepted.message}</p>
              ) : null}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={authLoading || isSubmitting || signupCooldown > 0}
              className="w-full"
            >
              {authLoading || isSubmitting
                ? 'Creating account & dispatching verification...'
                : signupCooldown > 0
                  ? `Please wait ${signupCooldown}s before retrying`
                  : 'Create Student Account'}
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-[var(--is-text-muted)]">
          Already registered?{' '}
          <Link
            to="/login"
            className="font-medium text-brand-blue hover:underline dark:text-[#E1B86A]"
          >
            Student Sign In
          </Link>
        </p>
      </div>
    </Container>
  )
}

/**
 * Student Email OTP Verification Page (`/verify-email`) featuring the Golden Key OTP experience.
 */
export function VerifyEmailPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const supabaseReady = isSupabaseConfigured()
  const verifyEmailOtp = useAuthStore((state) => state.verifyEmailOtp)
  const resendVerification = useAuthStore((state) => state.resendVerification)
  const getEmailCooldownSeconds = useAuthStore((state) => state.getEmailCooldownSeconds)
  const authSession = useAuthStore((state) => state.session)
  const authRole = useAuthStore((state) => state.role)
  const studentProfile = useAuthStore((state) => state.studentProfile)
  const signingOut = useAuthStore((state) => state.signingOut)

  const initialEmail =
    searchParams.get('email') || (location.state as { email?: string } | null)?.email || ''
  const [email, setEmail] = useState(initialEmail)
  const initialCooldown = initialEmail ? getEmailCooldownSeconds(initialEmail, 'resend') : 0

  if (supabaseReady && authSession && !signingOut) {
    if (authRole === 'librarian') {
      return <Navigate to="/admin/dashboard" replace />
    }
    return (
      <Navigate
        to={studentProfile?.onboarding_completed ? '/student/dashboard' : '/onboarding'}
        replace
      />
    )
  }

  return (
    <Container size="md" className="py-10">
      <div className="mx-auto max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <Badge variant="teal">Student Verification</Badge>
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">
            Verify Your College Email
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Enter your 6-digit verification code to forge your golden library key and activate your
            student account.
          </p>
        </div>

        <Card>
          <GoldenKeyOtpVerification
            email={email}
            codeLength={6}
            initialCooldownSeconds={initialCooldown}
            allowEmailEdit={!initialEmail}
            onEmailChange={setEmail}
            onVerify={async (token) => {
              if (!supabaseReady) {
                return {
                  ok: false,
                  error:
                    'Supabase Auth is required for OTP verification. Configure .env.local to verify real codes.',
                }
              }
              return verifyEmailOtp({ email, token })
            }}
            onResend={async () => resendVerification(email)}
            onSuccessRedirect={() => navigate('/onboarding', { replace: true })}
          />
        </Card>

        <p className="text-center text-xs text-[var(--is-text-muted)]">
          <Link
            to="/login"
            className="font-medium text-brand-blue hover:underline dark:text-[#E1B86A]"
          >
            Return to Student Sign In
          </Link>
        </p>
      </div>
    </Container>
  )
}

const forgotSchema = z.object({
  email: z.string().email('Enter a valid academic email address'),
})

/**
 * Page 10 — Forgot password recovery backed by Supabase Auth reset email flow.
 */
export function ForgotPasswordPage() {
  const supabaseReady = isSupabaseConfigured()
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset)
  const authLoading = useAuthStore((state) => state.loading)
  const pushToast = useToastStore((state) => state.push)
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | null>(null)
  const [resetCooldown, setResetCooldown] = useState(0)

  useEffect(() => {
    if (resetCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResetCooldown((s) => Math.max(0, s - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resetCooldown])

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  })

  const handleResetRequest = async (vals: z.infer<typeof forgotSchema>) => {
    if (authLoading || resetCooldown > 0) return
    setResetError(null)
    if (!supabaseReady) {
      setSubmittedEmail(vals.email)
      return
    }
    const res = await requestPasswordReset(vals.email)
    if (!res.ok) {
      setResetError(res.error ?? 'Could not dispatch reset email.')
      if (res.cooldownSeconds && res.cooldownSeconds > 0) {
        setResetCooldown(res.cooldownSeconds)
      }
      pushToast({
        title: res.rateLimited ? 'Please wait before retrying' : 'Recovery request failed',
        description: res.error ?? 'Could not dispatch reset email.',
        tone: res.rateLimited ? 'warning' : 'error',
      })
      return
    }
    setSubmittedEmail(vals.email)
    setResetCooldown(res.cooldownSeconds ?? 60)
    pushToast({
      title: 'Recovery email sent',
      description: `Check ${vals.email} for the time-limited reset link.`,
      tone: 'success',
    })
  }

  return (
    <Container size="md" className="py-12">
      <Card className="mx-auto max-w-md space-y-5">
        <div className="space-y-2">
          <Badge variant={supabaseReady ? 'teal' : 'neutral'}>Account Recovery</Badge>
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">Forgot Password</h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            {supabaseReady
              ? 'Enter your registered email to receive a secure password reset link.'
              : 'Password reset emails dispatch automatically once Supabase Auth is configured.'}
          </p>
        </div>

        {submittedEmail ? (
          <div className="space-y-4 rounded-xl border border-brand-teal/35 bg-brand-teal/10 p-4 text-sm">
            <p className="font-medium text-[var(--is-text)]">
              Recovery workflow {supabaseReady ? 'dispatched' : 'validated'} for{' '}
              <strong>{submittedEmail}</strong>.
            </p>
            <p className="text-xs text-[var(--is-text-muted)]">
              {supabaseReady
                ? 'Follow the link in your email to set a new password.'
                : 'In local preview mode without Supabase credentials, you can inspect the reset form below.'}
            </p>
            {!supabaseReady ? (
              <Link to="/reset-password">
                <Button variant="secondary" size="sm">
                  Preview Reset Password Page
                </Button>
              </Link>
            ) : null}
          </div>
        ) : (
          <form onSubmit={handleSubmit(handleResetRequest)} className="space-y-4" noValidate>
            {resetError ? (
              <div
                role="alert"
                className="rounded-xl border border-brand-error/30 bg-brand-error/10 px-3.5 py-2.5 text-xs font-medium text-brand-error"
              >
                {resetError}
              </div>
            ) : null}
            <div>
              <Input
                label="Registered Email"
                type="email"
                placeholder="student@university.edu"
                {...register('email')}
              />
              {errors.email ? (
                <p className="mt-1 text-xs text-brand-error">{errors.email.message}</p>
              ) : null}
            </div>
            <Button
              type="submit"
              variant="primary"
              disabled={authLoading || resetCooldown > 0}
              className="w-full"
            >
              {authLoading
                ? 'Sending...'
                : resetCooldown > 0
                  ? `Wait ${resetCooldown}s before retrying`
                  : 'Send Recovery Link'}
            </Button>
          </form>
        )}

        <Link
          to="/login"
          className="block text-center text-xs font-medium text-brand-blue hover:underline dark:text-[#E1B86A]"
        >
          Return to Login
        </Link>
      </Card>
    </Container>
  )
}

const resetSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your new password'),
  })
  .refine((vals) => vals.password === vals.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

function computePasswordStrength(value: string): { label: string; score: number } {
  let score = 0
  if (value.length >= 8) score++
  if (/[A-Z]/.test(value)) score++
  if (/[0-9]/.test(value)) score++
  if (/[^A-Za-z0-9]/.test(value)) score++
  const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong']
  return { label: labels[score] ?? 'Weak', score }
}

/**
 * Page 11 — Reset password form backed by Supabase Auth updateUser.
 */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const supabaseReady = isSupabaseConfigured()
  const updatePassword = useAuthStore((state) => state.updatePassword)
  const authLoading = useAuthStore((state) => state.loading)
  const pushToast = useToastStore((state) => state.push)
  const [passwordVal, setPasswordVal] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  })

  const strength = computePasswordStrength(passwordVal)

  const handleUpdate = async (vals: z.infer<typeof resetSchema>) => {
    if (!supabaseReady) {
      pushToast({
        title: 'Password criteria verified',
        description: 'Configure .env.local Supabase Auth to update credentials.',
        tone: 'info',
      })
      return
    }
    const res = await updatePassword(vals.password)
    if (!res.ok) {
      pushToast({
        title: 'Password update failed',
        description: res.error ?? 'Open a fresh recovery link from your email and retry.',
        tone: 'error',
      })
      return
    }
    pushToast({
      title: 'Password updated',
      description: 'Your account password has been updated.',
      tone: 'success',
    })
    navigate('/login')
  }

  return (
    <Container size="md" className="py-12">
      <Card className="mx-auto max-w-md space-y-5">
        <div className="space-y-2">
          <KeyRound className="h-5 w-5 text-brand-blue dark:text-[#E1B86A]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">Reset Password</h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            {supabaseReady
              ? 'Choose a strong new password for your IntelliShelf account.'
              : 'Password persistence requires configured Supabase Auth environment variables.'}
          </p>
        </div>

        <form onSubmit={handleSubmit(handleUpdate)} className="space-y-4" noValidate>
          <div>
            <Input
              label="New Password"
              type="password"
              {...register('password', {
                onChange: (event) => setPasswordVal(event.target.value),
              })}
            />
            {errors.password ? (
              <p className="mt-1 text-xs text-brand-error">{errors.password.message}</p>
            ) : null}
            <div className="mt-2 space-y-1">
              <div className="grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1.5 rounded-full ${
                      strength.score >= level ? 'bg-brand-teal' : 'bg-[var(--is-border)]'
                    }`}
                  />
                ))}
              </div>
              <p className="text-[11px] text-[var(--is-text-muted)]">Strength: {strength.label}</p>
            </div>
          </div>

          <div>
            <Input label="Confirm New Password" type="password" {...register('confirmPassword')} />
            {errors.confirmPassword ? (
              <p className="mt-1 text-xs text-brand-error">{errors.confirmPassword.message}</p>
            ) : null}
          </div>

          <Button type="submit" variant="primary" disabled={authLoading} className="w-full">
            {authLoading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </Card>
    </Container>
  )
}

/**
 * Page 12 — Student onboarding preferences persisted to Supabase student_profiles & user_interests.
 */
export function OnboardingPage() {
  const navigate = useNavigate()
  const supabaseReady = isSupabaseConfigured()
  const authSession = useAuthStore((state) => state.session)
  const authStudentProfile = useAuthStore((state) => state.studentProfile)
  const saveOnboarding = useAuthStore((state) => state.saveOnboarding)

  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const completeOnboarding = useLibraryStore((state) => state.completeOnboarding)
  const pushToast = useToastStore((state) => state.push)

  const currentStudent = students.find((s) => s.id === activeStudentId) ?? students[0]
  const [department, setDepartment] = useState(
    authStudentProfile?.department ??
      currentStudent?.department ??
      'Computer Science & Engineering',
  )
  const [academicYear, setAcademicYear] = useState(
    authStudentProfile?.academic_year ?? currentStudent?.academicYear ?? '2nd Year',
  )
  const [interests, setInterests] = useState<SubjectCategory[]>(
    currentStudent?.interests ?? ['Programming', 'Algorithms'],
  )
  const [preferredDifficulty, setPreferredDifficulty] = useState<BookDifficulty>(
    authStudentProfile?.preferred_difficulty ??
      currentStudent?.preferredDifficulty ??
      'Intermediate',
  )
  const [saving, setSaving] = useState(false)

  const toggleInterest = (subject: SubjectCategory) => {
    setInterests((prev) =>
      prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject],
    )
  }

  const handleSave = async () => {
    const finalInterests: SubjectCategory[] = interests.length > 0 ? interests : ['Programming']

    if (supabaseReady && authSession) {
      setSaving(true)
      const res = await saveOnboarding({
        department,
        academicYear,
        interests: finalInterests,
        preferredDifficulty,
      })
      setSaving(false)
      if (!res.ok) {
        pushToast({
          title: 'Failed to save preferences',
          description: res.error ?? 'Database error occurred.',
          tone: 'error',
        })
        return
      }
    }

    completeOnboarding({
      department,
      academicYear,
      interests: finalInterests,
      preferredDifficulty,
    })
    pushToast({
      title: 'Reading preferences saved',
      description: 'Personalized recommendations and dashboard picks updated.',
      tone: 'success',
    })
    navigate('/student/dashboard')
  }

  return (
    <Container size="md" className="py-10">
      <Card className="space-y-6 p-6 sm:p-8">
        <div className="space-y-2">
          <Badge variant="teal">Student Onboarding</Badge>
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Personalize Your IntelliShelf Experience
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Choose your department, year, and subjects so the recommendation engine prioritizes
            relevant books and shelf locations.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="Computer Science & Engineering">Computer Science & Engineering</option>
            <option value="Artificial Intelligence & Data Science">AI & Data Science</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Electronics & Communication">Electronics & Communication</option>
          </Select>

          <Select
            label="Academic Year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
          >
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </Select>

          <Select
            label="Preferred Learning Level"
            value={preferredDifficulty}
            onChange={(e) => setPreferredDifficulty(e.target.value as BookDifficulty)}
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </Select>
        </div>

        <div className="space-y-2.5">
          <label className="text-sm font-medium text-[var(--is-text)]">
            Subject Interests ({interests.length} selected)
          </label>
          <div className="flex flex-wrap gap-2">
            {ALL_SUBJECTS.map((subject) => {
              const selected = interests.includes(subject)
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => toggleInterest(subject)}
                  aria-pressed={selected}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selected
                      ? 'border-brand-blue bg-brand-blue text-white'
                      : 'border-[var(--is-border)] bg-[var(--is-surface-muted)] text-[var(--is-text-secondary)] hover:border-brand-blue'
                  }`}
                >
                  {selected ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                  <span>{subject}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-[var(--is-border)] pt-4">
          <Link to="/student/dashboard">
            <Button variant="ghost">Skip for Now</Button>
          </Link>
          <Button variant="primary" size="lg" disabled={saving} onClick={handleSave}>
            <span>{saving ? 'Saving...' : 'Save & Open Student Dashboard'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </Card>
    </Container>
  )
}
