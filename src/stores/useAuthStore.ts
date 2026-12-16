import type { Session, User } from '@supabase/supabase-js'
import { create } from 'zustand'
import { isSupabaseConfigured } from '@/config/env'
import { formatSupabaseAuthError } from '@/lib/supabase/authErrors'
import { AUTH_STORAGE_KEY, getSupabaseClient } from '@/lib/supabase/client'
import type { AppRole, BookDifficultyDb, Database } from '@/types/database'

type ProfileRow = Database['public']['Tables']['profiles']['Row']
type StudentProfileRow = Database['public']['Tables']['student_profiles']['Row']
type LibrarianProfileRow = Database['public']['Tables']['librarian_profiles']['Row']

interface AuthState {
  session: Session | null
  user: User | null
  role: AppRole | null
  profile: ProfileRow | null
  studentProfile: StudentProfileRow | null
  librarianProfile: LibrarianProfileRow | null
  loading: boolean
  initialized: boolean
  signingOut: boolean
  error: string | null
  initialize: () => Promise<void>
  refreshIdentity: (session: Session | null) => Promise<AppRole | null>
  signInWithPassword: (params: {
    email: string
    password: string
  }) => Promise<{ ok: boolean; role: AppRole | null; error?: string; unverified?: boolean }>
  signInStaffWithPassword: (params: {
    email: string
    password: string
  }) => Promise<{ ok: boolean; role: AppRole | null; error?: string }>
  signUpStudent: (params: {
    fullName: string
    email: string
    studentCode: string
    department: string
    academicYear: string
    password: string
  }) => Promise<{
    ok: boolean
    requiresVerification: boolean
    alreadyRegistered?: boolean
    rateLimited?: boolean
    cooldownSeconds?: number
    error?: string
  }>
  verifyEmailOtp: (params: {
    email: string
    token: string
  }) => Promise<{ ok: boolean; error?: string }>
  resendVerification: (email: string) => Promise<{
    ok: boolean
    rateLimited?: boolean
    cooldownSeconds?: number
    error?: string
  }>
  requestPasswordReset: (email: string) => Promise<{
    ok: boolean
    rateLimited?: boolean
    cooldownSeconds?: number
    error?: string
  }>
  getEmailCooldownSeconds: (email: string, kind: 'signup' | 'resend' | 'reset') => number
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>
  uploadAvatarPhoto: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>
  saveOnboarding: (params: {
    department: string
    academicYear: string
    interests: string[]
    preferredDifficulty: BookDifficultyDb
  }) => Promise<{ ok: boolean; error?: string }>
  updateLibrarianProfile: (params: {
    fullName: string
    title: string
    deskLocation: string
  }) => Promise<{ ok: boolean; error?: string }>
  signOut: () => Promise<void>
}

let listenerRegistered = false
let storageListenerRegistered = false
let initPromise: Promise<void> | null = null
let inFlightToken: string | null = null
let inFlightRolePromise: Promise<AppRole | null> | null = null
const inFlightEmailActions = new Set<string>()
const emailCooldownsUntil = new Map<string, number>()

const COOLDOWN_STORAGE_PREFIX = 'intellishelf_email_cd_'

function getCooldownKey(email: string, kind: 'signup' | 'resend' | 'reset'): string {
  return `${kind}:${email.trim().toLowerCase()}`
}

function readEmailCooldownSeconds(email: string, kind: 'signup' | 'resend' | 'reset'): number {
  const key = getCooldownKey(email, kind)
  let until = emailCooldownsUntil.get(key) ?? 0
  if (!until && typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(`${COOLDOWN_STORAGE_PREFIX}${key}`)
      if (raw) until = Number(raw) || 0
    } catch {
      // Ignore storage read failures
    }
  }
  const remaining = Math.ceil((until - Date.now()) / 1000)
  return remaining > 0 ? remaining : 0
}

function setEmailCooldownSeconds(
  email: string,
  kind: 'signup' | 'resend' | 'reset',
  seconds: number,
): void {
  const key = getCooldownKey(email, kind)
  const until = Date.now() + Math.max(1, seconds) * 1000
  emailCooldownsUntil.set(key, until)
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(`${COOLDOWN_STORAGE_PREFIX}${key}`, String(until))
    } catch {
      // Ignore storage write failures
    }
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  role: null,
  profile: null,
  studentProfile: null,
  librarianProfile: null,
  loading: false,
  initialized: !isSupabaseConfigured(),
  signingOut: false,
  error: null,

  refreshIdentity: async (session) => {
    const supabase = getSupabaseClient()
    if (!supabase || !session?.user) {
      inFlightToken = null
      inFlightRolePromise = null
      set({
        session: null,
        user: null,
        role: null,
        profile: null,
        studentProfile: null,
        librarianProfile: null,
        loading: false,
        initialized: true,
      })
      return null
    }

    if (inFlightToken === session.access_token && inFlightRolePromise) {
      return inFlightRolePromise
    }

    // Avoid flashing loading skeletons during background token refreshes when already signed in
    const hadActiveUser = Boolean(get().session && get().user?.id === session.user.id)

    const work = (async (): Promise<AppRole | null> => {
      if (!hadActiveUser) {
        set({ loading: true, signingOut: false, error: null })
      } else {
        set({ signingOut: false, error: null })
      }
      try {
        void supabase.realtime.setAuth(session.access_token).catch(() => undefined)
        const uid = session.user.id
        const [roleRes, { data: profileRow }, { data: studentRow }, { data: librarianRow }] =
          await Promise.all([
            supabase.from('user_roles').select('role').eq('user_id', uid).maybeSingle(),
            supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
            supabase.from('student_profiles').select('*').eq('user_id', uid).maybeSingle(),
            supabase.from('librarian_profiles').select('*').eq('user_id', uid).maybeSingle(),
          ])

        let roleData = roleRes.data as { role: AppRole } | null
        if (roleRes.error || !roleData) {
          const retryRole = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', uid)
            .maybeSingle()
          if (retryRole.data) {
            roleData = retryRole.data as { role: AppRole }
          }
        }

        const resolvedRole: AppRole = roleData?.role ?? get().role ?? 'student'
        set({
          session,
          user: session.user,
          role: resolvedRole,
          profile: (profileRow as ProfileRow | null) ?? get().profile ?? null,
          studentProfile: (studentRow as StudentProfileRow | null) ?? get().studentProfile ?? null,
          librarianProfile:
            resolvedRole === 'librarian'
              ? ((librarianRow as LibrarianProfileRow | null) ?? get().librarianProfile ?? null)
              : null,
          loading: false,
          initialized: true,
          signingOut: false,
        })
        return resolvedRole
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to load user authorization profile.',
          loading: false,
          initialized: true,
        })
        return get().role
      } finally {
        if (inFlightToken === session.access_token) {
          inFlightToken = null
          inFlightRolePromise = null
        }
      }
    })()

    inFlightToken = session.access_token
    inFlightRolePromise = work
    return work
  },

  initialize: async () => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      set({ initialized: true, loading: false })
      return
    }
    if (initPromise) return initPromise

    initPromise = (async () => {
      if (!listenerRegistered) {
        listenerRegistered = true
        supabase.auth.onAuthStateChange((event, nextSession) => {
          if (event === 'SIGNED_OUT' || !nextSession) {
            void get().refreshIdentity(null)
            return
          }
          // Skip redundant re-hydration if this exact access token is already hydrated
          const curr = get()
          if (
            curr.session?.access_token === nextSession.access_token &&
            curr.user?.id === nextSession.user.id &&
            curr.initialized
          ) {
            set({ session: nextSession, user: nextSession.user })
            return
          }
          void get().refreshIdentity(nextSession)
        })
      }

      if (!storageListenerRegistered && typeof window !== 'undefined') {
        storageListenerRegistered = true
        window.addEventListener('storage', (event) => {
          if (event.key !== AUTH_STORAGE_KEY) return
          void supabase.auth.getSession().then(({ data }) => {
            void get().refreshIdentity(data.session)
          })
        })
      }

      set({ loading: true })
      const { data, error } = await supabase.auth.getSession()
      if (error) {
        set({
          session: null,
          user: null,
          role: null,
          profile: null,
          studentProfile: null,
          error: error.message,
          loading: false,
          initialized: true,
        })
        return
      }
      await get().refreshIdentity(data.session)
    })()

    try {
      await initPromise
    } finally {
      initPromise = null
    }
  },

  signInWithPassword: async ({ email, password }) => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return { ok: false, role: null, error: 'Supabase Auth is not configured.' }
    }
    set({ loading: true, error: null })
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      const formatted = formatSupabaseAuthError(error.message)
      set({ loading: false, error: formatted.message })
      return {
        ok: false,
        role: null,
        error: formatted.message,
        unverified: formatted.isUnverifiedAccount,
      }
    }
    const resolvedRole = await get().refreshIdentity(data.session)
    return { ok: true, role: resolvedRole }
  },

  signInStaffWithPassword: async ({ email, password }) => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return { ok: false, role: null, error: 'Supabase Auth is not configured.' }
    }
    set({ loading: true, error: null })
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      const formatted = formatSupabaseAuthError(error.message)
      set({ loading: false, error: formatted.message })
      return { ok: false, role: null, error: formatted.message }
    }
    const resolvedRole = await get().refreshIdentity(data.session)
    if (resolvedRole !== 'librarian') {
      await get().signOut()
      const msg =
        'Access denied: this portal is restricted to authorized Library Staff. Please sign in through the Student Login page.'
      set({ loading: false, error: msg })
      return { ok: false, role: resolvedRole, error: msg }
    }
    return { ok: true, role: resolvedRole }
  },

  signUpStudent: async ({ fullName, email, studentCode, department, academicYear, password }) => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return {
        ok: false,
        requiresVerification: false,
        error: 'Supabase Auth is not configured.',
      }
    }

    const normalizedEmail = email.trim().toLowerCase()
    const actionKey = getCooldownKey(normalizedEmail, 'signup')
    if (inFlightEmailActions.has(actionKey)) {
      return {
        ok: false,
        requiresVerification: false,
        error: 'Your registration request is already in progress. Please wait a moment.',
      }
    }

    const activeCooldown = readEmailCooldownSeconds(normalizedEmail, 'signup')
    if (activeCooldown > 0) {
      return {
        ok: false,
        requiresVerification: false,
        rateLimited: true,
        cooldownSeconds: activeCooldown,
        error: `A verification email was recently requested for ${normalizedEmail}. Please wait ${activeCooldown}s or enter the code already sent to your inbox.`,
      }
    }

    inFlightEmailActions.add(actionKey)
    set({ loading: true, error: null })
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo:
            typeof window !== 'undefined' ? `${window.location.origin}/onboarding` : undefined,
          // Never send role from client; Postgres trigger enforces 'student' role
          data: {
            full_name: fullName.trim(),
            student_code: studentCode.trim().toUpperCase(),
            department,
            academic_year: academicYear,
          },
        },
      })

      if (error) {
        const formatted = formatSupabaseAuthError(error.message)
        if (formatted.isRateLimited) {
          setEmailCooldownSeconds(normalizedEmail, 'signup', formatted.suggestedCooldownSeconds)
          setEmailCooldownSeconds(normalizedEmail, 'resend', formatted.suggestedCooldownSeconds)
        }
        set({ loading: false, error: formatted.message })
        return {
          ok: false,
          requiresVerification: false,
          alreadyRegistered: formatted.isAlreadyRegistered,
          rateLimited: formatted.isRateLimited,
          cooldownSeconds: formatted.suggestedCooldownSeconds || undefined,
          error: formatted.message,
        }
      }

      // When email confirmation is active and user already exists, Supabase returns identities: []
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        const formatted = formatSupabaseAuthError('User already registered')
        set({ loading: false, error: formatted.message })
        return {
          ok: false,
          requiresVerification: false,
          alreadyRegistered: true,
          error: formatted.message,
        }
      }

      if (data.session) {
        await get().refreshIdentity(data.session)
        return { ok: true, requiresVerification: false }
      }

      setEmailCooldownSeconds(normalizedEmail, 'signup', 60)
      setEmailCooldownSeconds(normalizedEmail, 'resend', 60)
      set({ loading: false })
      return { ok: true, requiresVerification: true, cooldownSeconds: 60 }
    } finally {
      inFlightEmailActions.delete(actionKey)
    }
  },

  verifyEmailOtp: async ({ email, token }) => {
    const supabase = getSupabaseClient()
    if (!supabase) return { ok: false, error: 'Supabase Auth is not configured.' }
    set({ loading: true, error: null })
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'signup',
    })
    if (error) {
      const formatted = formatSupabaseAuthError(error.message)
      set({ loading: false, error: formatted.message })
      return { ok: false, error: formatted.message }
    }
    if (data.session) {
      await get().refreshIdentity(data.session)
    } else {
      set({ loading: false })
    }
    return { ok: true }
  },

  resendVerification: async (email) => {
    const supabase = getSupabaseClient()
    if (!supabase) return { ok: false, error: 'Supabase Auth is not configured.' }
    const normalizedEmail = email.trim().toLowerCase()
    const actionKey = getCooldownKey(normalizedEmail, 'resend')
    if (inFlightEmailActions.has(actionKey)) {
      return { ok: false, error: 'Resend already in progress. Please wait.' }
    }

    const activeCooldown = readEmailCooldownSeconds(normalizedEmail, 'resend')
    if (activeCooldown > 0) {
      return {
        ok: false,
        rateLimited: true,
        cooldownSeconds: activeCooldown,
        error: `Please wait ${activeCooldown}s before requesting another verification email.`,
      }
    }

    inFlightEmailActions.add(actionKey)
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: normalizedEmail,
      })
      if (error) {
        const formatted = formatSupabaseAuthError(error.message)
        if (formatted.isRateLimited) {
          setEmailCooldownSeconds(normalizedEmail, 'resend', formatted.suggestedCooldownSeconds)
        }
        return {
          ok: false,
          rateLimited: formatted.isRateLimited,
          cooldownSeconds: formatted.suggestedCooldownSeconds || undefined,
          error: formatted.message,
        }
      }
      setEmailCooldownSeconds(normalizedEmail, 'resend', 60)
      return { ok: true, cooldownSeconds: 60 }
    } finally {
      inFlightEmailActions.delete(actionKey)
    }
  },

  requestPasswordReset: async (email) => {
    const supabase = getSupabaseClient()
    if (!supabase) return { ok: false, error: 'Supabase Auth is not configured.' }
    const normalizedEmail = email.trim().toLowerCase()
    const actionKey = getCooldownKey(normalizedEmail, 'reset')
    if (inFlightEmailActions.has(actionKey)) {
      return { ok: false, error: 'Recovery email request already in progress.' }
    }

    const activeCooldown = readEmailCooldownSeconds(normalizedEmail, 'reset')
    if (activeCooldown > 0) {
      return {
        ok: false,
        rateLimited: true,
        cooldownSeconds: activeCooldown,
        error: `Please wait ${activeCooldown}s before requesting another password reset email.`,
      }
    }

    inFlightEmailActions.add(actionKey)
    set({ loading: true, error: null })
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo:
          typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined,
      })
      if (error) {
        const formatted = formatSupabaseAuthError(error.message)
        if (formatted.isRateLimited) {
          setEmailCooldownSeconds(normalizedEmail, 'reset', formatted.suggestedCooldownSeconds)
        }
        set({ loading: false, error: formatted.message })
        return {
          ok: false,
          rateLimited: formatted.isRateLimited,
          cooldownSeconds: formatted.suggestedCooldownSeconds || undefined,
          error: formatted.message,
        }
      }
      setEmailCooldownSeconds(normalizedEmail, 'reset', 60)
      set({ loading: false, error: null })
      return { ok: true, cooldownSeconds: 60 }
    } finally {
      inFlightEmailActions.delete(actionKey)
    }
  },

  getEmailCooldownSeconds: (email, kind) => readEmailCooldownSeconds(email, kind),

  updatePassword: async (newPassword) => {
    const supabase = getSupabaseClient()
    if (!supabase) return { ok: false, error: 'Supabase Auth is not configured.' }
    set({ loading: true, error: null })
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    set({ loading: false, error: error?.message ?? null })
    return error ? { ok: false, error: error.message } : { ok: true }
  },

  uploadAvatarPhoto: async (file) => {
    const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp'])
    if (!allowedMime.has(file.type)) {
      return { ok: false, error: 'Only JPEG, PNG, or WebP images are supported.' }
    }
    if (file.size > 2 * 1024 * 1024) {
      return { ok: false, error: 'Profile photo must be 2 MB or smaller.' }
    }
    const supabase = getSupabaseClient()
    const uid = get().user?.id
    if (!supabase || !uid) {
      return { ok: false, error: 'Authenticated session required.' }
    }
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${uid}/avatar-${Date.now()}.${ext}`
    const { error: uploadErr } = await supabase.storage.from('avatars').upload(path, file, {
      contentType: file.type,
      upsert: true,
    })
    if (uploadErr) return { ok: false, error: uploadErr.message }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    const { error: profErr } = await supabase
      .from('profiles')
      .update({ avatar_url: data.publicUrl })
      .eq('id', uid)
    if (profErr) return { ok: false, error: profErr.message }

    await get().refreshIdentity(get().session)
    return { ok: true, url: data.publicUrl }
  },

  saveOnboarding: async ({ department, academicYear, interests, preferredDifficulty }) => {
    const supabase = getSupabaseClient()
    const uid = get().user?.id
    if (!supabase || !uid) {
      return { ok: false, error: 'Authenticated session required.' }
    }

    const { error: spErr } = await supabase
      .from('student_profiles')
      .update({
        department,
        academic_year: academicYear,
        preferred_difficulty: preferredDifficulty,
        onboarding_completed: true,
      })
      .eq('user_id', uid)

    if (spErr) {
      return { ok: false, error: spErr.message }
    }

    const { error: delErr } = await supabase.from('user_interests').delete().eq('student_id', uid)
    if (delErr) {
      return { ok: false, error: delErr.message }
    }

    if (interests.length > 0) {
      const { error: insErr } = await supabase.from('user_interests').insert(
        interests.map((subject) => ({
          student_id: uid,
          subject,
          weight: 1.0,
        })),
      )
      if (insErr) {
        return { ok: false, error: insErr.message }
      }
    }

    await get().refreshIdentity(get().session)
    return { ok: true }
  },

  updateLibrarianProfile: async ({ fullName, title, deskLocation }) => {
    const supabase = getSupabaseClient()
    const uid = get().user?.id
    if (!supabase || !uid) {
      return { ok: false, error: 'Authenticated librarian session required.' }
    }

    const [profRes, staffRes] = await Promise.all([
      supabase.from('profiles').update({ full_name: fullName.trim() }).eq('id', uid),
      supabase
        .from('librarian_profiles')
        .update({ title: title.trim(), desk_location: deskLocation.trim() })
        .eq('user_id', uid),
    ])

    if (profRes.error) return { ok: false, error: profRes.error.message }
    if (staffRes.error) return { ok: false, error: staffRes.error.message }

    await get().refreshIdentity(get().session)
    return { ok: true }
  },

  signOut: async () => {
    const supabase = getSupabaseClient()
    inFlightToken = null
    inFlightRolePromise = null
    set({
      signingOut: true,
      session: null,
      user: null,
      role: null,
      profile: null,
      studentProfile: null,
      librarianProfile: null,
      loading: false,
      error: null,
    })
    if (supabase) {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined)
    }
    setTimeout(() => {
      if (!get().session) set({ signingOut: false })
    }, 150)
  },
}))
