import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  Shield,
  UserRound,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Container } from '@/components/layout'
import { Badge, BrandMark, Button, Card, Input, Select } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { ALL_SUBJECTS } from '@/data/books'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { BookDifficulty, SubjectCategory } from '@/types/library'

const loginSchema = z.object({
  identifier: z.string().email('Enter a valid academic email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
})

type LoginFormValues = z.infer<typeof loginSchema>

/**
 * Page 8 — Login interface powered by Supabase Auth with strict server-verified role routing
 * and explicit local demo portal preview links when unconfigured.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const supabaseReady = isSupabaseConfigured()
  const signInWithPassword = useAuthStore((state) => state.signInWithPassword)
  const authLoading = useAuthStore((state) => state.loading)
  const authSession = useAuthStore((state) => state.session)
  const authRole = useAuthStore((state) => state.role)
  const authInitialized = useAuthStore((state) => state.initialized)
  const signingOut = useAuthStore((state) => state.signingOut)
  const setDemoRole = useLibraryStore((state) => state.setDemoRole)
  const pushToast = useToastStore((state) => state.push)
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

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
      redirectTo || (authRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard')
    return <Navigate to={destination} replace />
  }

  const onSubmit = async (data: LoginFormValues) => {
    setFormError(null)
    if (!supabaseReady) {
      pushToast({
        title: 'Supabase environment not configured',
        description:
          'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local for live sign-in, or use Demo access below.',
        tone: 'info',
      })
      return
    }

    const res = await signInWithPassword({
      email: data.identifier,
      password: data.password,
    })

    if (!res.ok) {
      setFormError(res.error ?? 'Unable to verify credentials.')
      pushToast({
        title: 'Sign in failed',
        description: res.error ?? 'Check your email and password.',
        tone: 'error',
      })
      return
    }

    pushToast({
      title: 'Signed in successfully',
      description:
        res.role === 'librarian' ? 'Librarian session authenticated.' : 'Welcome to IntelliShelf.',
      tone: 'success',
    })

    if (redirectTo) {
      navigate(redirectTo, { replace: true })
    } else {
      navigate(res.role === 'librarian' ? '/admin/dashboard' : '/student/dashboard', {
        replace: true,
      })
    }
  }

  return (
    <Container size="md" className="py-10">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <BrandMark />
          <div className="pt-1">
            <Badge variant={supabaseReady ? 'teal' : 'warning'}>
              {supabaseReady ? 'Supabase Auth Active' : 'Local Preview Mode (.env.local unset)'}
            </Badge>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[var(--is-text)]">
            Sign in to IntelliShelf
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            {supabaseReady
              ? 'Use your verified student or staff credentials to access your library portal.'
              : 'Live authentication activates automatically once Supabase environment variables are configured.'}
          </p>
        </div>

        <Card className="space-y-5">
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
                label="Academic Email"
                type="email"
                placeholder="student@university.edu"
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
                Explore Frontend Portals (Local Demo Mode)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setDemoRole('student')
                    navigate('/student/dashboard')
                  }}
                >
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Student Demo</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDemoRole('librarian')
                    navigate('/admin/dashboard')
                  }}
                >
                  <Shield className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                  <span>Librarian Demo</span>
                </Button>
              </div>
            </div>
          ) : null}
        </Card>

        <p className="text-center text-sm text-[var(--is-text-muted)]">
          New student?{' '}
          <Link
            to="/register"
            className="font-medium text-brand-blue hover:underline dark:text-[#E1B86A]"
          >
            Create student account
          </Link>
        </p>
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

/**
 * Page 9 — Student registration interface with Zod validation, Supabase Auth signup,
 * email verification state, and strict server-enforced student role assignment.
 */
export function RegisterPage() {
  const navigate = useNavigate()
  const supabaseReady = isSupabaseConfigured()
  const signUpStudent = useAuthStore((state) => state.signUpStudent)
  const resendVerification = useAuthStore((state) => state.resendVerification)
  const authLoading = useAuthStore((state) => state.loading)
  const authSession = useAuthStore((state) => state.session)
  const authRole = useAuthStore((state) => state.role)
  const authInitialized = useAuthStore((state) => state.initialized)
  const signingOut = useAuthStore((state) => state.signingOut)
  const pushToast = useToastStore((state) => state.push)

  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      department: 'Computer Science & Engineering',
      academicYear: '2nd Year',
    },
  })

  if (supabaseReady && authInitialized && authSession && !signingOut) {
    return (
      <Navigate to={authRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard'} replace />
    )
  }

  const onSubmit = async (data: RegisterFormValues) => {
    setFormError(null)
    if (!supabaseReady) {
      pushToast({
        title: 'Registration validated (Preview Mode)',
        description:
          'Configure .env.local to register real Supabase Auth accounts. Opening onboarding preview.',
        tone: 'info',
      })
      navigate('/onboarding')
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
      return
    }

    if (res.requiresVerification) {
      setPendingVerificationEmail(data.email.trim())
      pushToast({
        title: 'Verify your email',
        description: `A confirmation link was dispatched to ${data.email}.`,
        tone: 'success',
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
            Public registration provisions standard student privileges only. Librarian access
            requires administrator provisioning.
          </p>
        </div>

        <Card>
          {pendingVerificationEmail ? (
            <div className="space-y-4 p-2 text-center">
              <MailCheck className="mx-auto h-10 w-10 text-brand-teal" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[var(--is-text)]">
                Check your academic inbox
              </h2>
              <p className="text-sm text-[var(--is-text-muted)]">
                We sent a verification link to <strong>{pendingVerificationEmail}</strong>. Open the
                link to confirm your account and continue to onboarding.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button
                  variant="outline"
                  onClick={async () => {
                    const res = await resendVerification(pendingVerificationEmail)
                    pushToast({
                      title: res.ok ? 'Verification email resent' : 'Unable to resend link',
                      description: res.ok
                        ? `Check ${pendingVerificationEmail}`
                        : (res.error ?? 'Try again shortly.'),
                      tone: res.ok ? 'success' : 'error',
                    })
                  }}
                >
                  Resend Confirmation Email
                </Button>
                <Link to="/login">
                  <Button variant="primary">Go to Sign In</Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {formError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-brand-error/30 bg-brand-error/10 px-3.5 py-2.5 text-xs font-medium text-brand-error"
                >
                  {formError}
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
                  <Input
                    label="Confirm Password"
                    type="password"
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword ? (
                    <p className="mt-1 text-xs text-brand-error">
                      {errors.confirmPassword.message}
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label className="inline-flex items-start gap-2 text-xs text-[var(--is-text-secondary)]">
                  <input
                    type="checkbox"
                    {...register('termsAccepted')}
                    className="mt-0.5 rounded"
                  />
                  <span>
                    I accept library borrowing policies and understand my account will be
                    provisioned with standard student access.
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
                disabled={authLoading}
                className="w-full"
              >
                {authLoading ? 'Creating account...' : 'Create Student Account'}
              </Button>
            </form>
          )}
        </Card>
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  })

  const handleResetRequest = async (vals: z.infer<typeof forgotSchema>) => {
    if (!supabaseReady) {
      setSubmittedEmail(vals.email)
      return
    }
    const res = await requestPasswordReset(vals.email)
    if (!res.ok) {
      pushToast({
        title: 'Recovery request failed',
        description: res.error ?? 'Could not dispatch reset email.',
        tone: 'error',
      })
      return
    }
    setSubmittedEmail(vals.email)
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
            <Button type="submit" variant="primary" disabled={authLoading} className="w-full">
              {authLoading ? 'Sending...' : 'Send Recovery Link'}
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
