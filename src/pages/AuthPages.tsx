import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Shield, UserRound } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Container } from '@/components/layout'
import { Badge, BrandMark, Button, Card, Input, Select } from '@/components/ui'
import { ALL_SUBJECTS } from '@/data/books'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { BookDifficulty, SubjectCategory } from '@/types/library'

const loginSchema = z.object({
  identifier: z.string().min(3, 'Enter a valid email or student ID'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
})

type LoginFormValues = z.infer<typeof loginSchema>

/**
 * Page 8 — Login interface with Zod validation and explicit demonstration portal access.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const setDemoRole = useLibraryStore((state) => state.setDemoRole)
  const pushToast = useToastStore((state) => state.push)
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = (data: LoginFormValues) => {
    void data
    pushToast({
      title: 'Backend authentication required',
      description:
        'Live sign-in will connect to Supabase Auth later. Use Student Demo or Librarian Demo below to explore portals.',
      tone: 'info',
    })
  }

  return (
    <Container size="md" className="py-10">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <BrandMark />
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)]">
            Sign in to IntelliShelf
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Credentials are not stored locally; live authentication will use Supabase Auth.
          </p>
        </div>

        <Card className="space-y-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <Input
                label="Email or Student ID"
                placeholder="aarav.demo@intellishelf.edu or CS2026-014"
                autoComplete="username"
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
                <span>Remember session preference</span>
              </label>
              <Link to="/forgot-password" className="font-medium text-brand-blue hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Sign In (Requires Backend)
            </Button>
          </form>

          <div className="border-t border-[var(--is-border)] pt-4 space-y-2.5">
            <p className="text-center text-xs font-medium text-[var(--is-text-muted)]">
              Explore Frontend Portals (Demonstration Access)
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
        </Card>

        <p className="text-center text-sm text-[var(--is-text-muted)]">
          New student?{' '}
          <Link to="/register" className="font-medium text-brand-blue hover:underline">
            Create registration request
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
 * Page 9 — Student registration interface with Zod schema validation.
 */
export function RegisterPage() {
  const navigate = useNavigate()
  const pushToast = useToastStore((state) => state.push)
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

  const onSubmit = (data: RegisterFormValues) => {
    void data
    pushToast({
      title: 'Registration validated (Demo)',
      description:
        'Account creation requires Supabase Auth integration. Continuing to onboarding preferences.',
      tone: 'success',
    })
    navigate('/onboarding')
  }

  return (
    <Container size="md" className="py-10">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="blue">Registration</Badge>
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">
            Create Your IntelliShelf Student Profile
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            No passwords are persisted locally. Form validates inputs before future backend signup.
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
                  I acknowledge this frontend demonstration does not create a live institutional
                  account until backend integration is connected.
                </span>
              </label>
              {errors.termsAccepted ? (
                <p className="mt-1 text-xs text-brand-error">{errors.termsAccepted.message}</p>
              ) : null}
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Continue to Student Onboarding
            </Button>
          </form>
        </Card>
      </div>
    </Container>
  )
}

const forgotSchema = z.object({
  email: z.string().email('Enter a valid academic email address'),
})

/**
 * Page 10 — Forgot password recovery instructions.
 */
export function ForgotPasswordPage() {
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  })

  return (
    <Container size="md" className="py-12">
      <Card className="mx-auto max-w-md space-y-5">
        <div className="space-y-2">
          <Badge variant="neutral">Account Recovery</Badge>
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">Forgot Password</h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Password reset emails require Supabase Authentication in backend integration.
          </p>
        </div>

        {submittedEmail ? (
          <div className="space-y-4 rounded-xl border border-brand-teal/35 bg-brand-teal/10 p-4 text-sm">
            <p className="font-medium text-[var(--is-text)]">
              Recovery workflow validated for <strong>{submittedEmail}</strong>.
            </p>
            <p className="text-xs text-[var(--is-text-muted)]">
              In production, a time-limited reset link will be dispatched to your inbox. You can
              preview the reset form below.
            </p>
            <Link to="/reset-password">
              <Button variant="secondary" size="sm">
                Preview Reset Password Page
              </Button>
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit((vals) => setSubmittedEmail(vals.email))}
            className="space-y-4"
            noValidate
          >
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
            <Button type="submit" variant="primary" className="w-full">
              Validate Recovery Request
            </Button>
          </form>
        )}

        <Link to="/login" className="block text-center text-xs font-medium text-brand-blue">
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
 * Page 11 — Reset password form with live strength indicator.
 */
export function ResetPasswordPage() {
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

  return (
    <Container size="md" className="py-12">
      <Card className="mx-auto max-w-md space-y-5">
        <div className="space-y-2">
          <KeyRound className="h-5 w-5 text-brand-blue" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">Reset Password</h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Enter a new password. Persistence requires backend Supabase Auth integration.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(() => {
            pushToast({
              title: 'Password criteria verified',
              description: 'Backend integration is required to update credentials.',
              tone: 'info',
            })
          })}
          className="space-y-4"
          noValidate
        >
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

          <Button type="submit" variant="primary" className="w-full">
            Update Password (Requires Backend)
          </Button>
        </form>
      </Card>
    </Container>
  )
}

/**
 * Page 12 — Student onboarding preferences configuring personalized recommendations.
 */
export function OnboardingPage() {
  const navigate = useNavigate()
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const completeOnboarding = useLibraryStore((state) => state.completeOnboarding)
  const pushToast = useToastStore((state) => state.push)

  const currentStudent = students.find((s) => s.id === activeStudentId) ?? students[0]
  const [department, setDepartment] = useState(currentStudent.department)
  const [academicYear, setAcademicYear] = useState(currentStudent.academicYear)
  const [interests, setInterests] = useState<SubjectCategory[]>(currentStudent.interests)
  const [preferredDifficulty, setPreferredDifficulty] = useState<BookDifficulty>(
    currentStudent.preferredDifficulty,
  )

  const toggleInterest = (subject: SubjectCategory) => {
    setInterests((prev) =>
      prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject],
    )
  }

  const handleSave = () => {
    completeOnboarding({
      department,
      academicYear,
      interests: interests.length > 0 ? interests : ['Programming'],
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
          <Button variant="primary" size="lg" onClick={handleSave}>
            <span>Save & Open Student Dashboard</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </Card>
    </Container>
  )
}
