// The staff session as a Zustand store. `persist` keeps it in localStorage so it survives
// refreshes, new tabs and a browser restart; the rotating refresh token
// (POST /api/auth/staff/refresh) renews the 15-minute access token before it runs out.
//
// The backend treats a reused refresh token as theft and revokes every session of that staff
// member, so only one tab refreshes at a time (Web Locks), and every tab re-reads what another
// tab stored (the `storage` event → persist.rehydrate).
//
// Components read `staff` (who is signed in) and the actions; the access token itself is read
// where it is sent (currentAuthToken in api/http.ts), so a refresh re-renders nothing.

import { create } from 'zustand'
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { apiOrigin, setAuthToken, setTokenRefresher, setUnauthorizedHandler, UserFacingError } from '../api/http'
import { apiFetch } from '../lib/apiFetch'
import { request, type Session, type Staff } from '../lib/staffApi'
import { dismissToast } from './toastStore'

export const SESSION_KEY = 'callcs.workspace-session'
const LOCK_NAME = 'callcs.session-refresh'
/** Retry interval when a timed refresh fails on the network (the session stays signed in). */
const RETRY_MS = 30_000

type AuthState = {
  /** Tokens and profile from login or the last refresh. The only part that is persisted. */
  session: Session | null
  /**
   * The signed-in staff member. Stays the same object while only the tokens rotate, so a
   * component that selects it re-renders on sign-in, sign-out or a change of account only.
   */
  staff: Staff | null
  login: (credentials: { identifier: string; password: string }) => Promise<void>
  /** Revokes the refresh token on the backend (best effort) and forgets the session. */
  signOut: () => void
}

type Persisted = { session: Session | null }

const time = (value: string | undefined) => (value ? Date.parse(value) : Number.NaN)

function valid(session: Session | null | undefined): session is Session {
  if (!session || typeof session.token !== 'string' || !session.token) return false
  if (!session.staff || !['AGENT', 'SUPERVISOR', 'ADMIN'].includes(session.staff.role)) return false
  const now = Date.now()
  // Usable while either the access token or the refresh token is still alive.
  return time(session.expiresAt) > now || (Boolean(session.refreshToken) && time(session.refreshExpiresAt) > now)
}

/** localStorage, tolerant of blocked storage and of the format used before Zustand. */
const storage: PersistStorage<Persisted> = {
  getItem(name) {
    try {
      const raw = localStorage.getItem(name)
      const value = raw ? (JSON.parse(raw) as StorageValue<Persisted> | Session) : null
      if (!value) return null
      // Version 0: the session object itself was stored, without the { state, version } wrapper.
      return 'state' in value ? value : { state: { session: value }, version: 0 }
    } catch {
      // Invalid data or blocked storage: sign in again.
      return null
    }
  },
  setItem(name, value) {
    try {
      if (value.state.session) localStorage.setItem(name, JSON.stringify(value))
      else localStorage.removeItem(name)
    } catch {
      // The in-memory session still works if the browser blocks storage.
    }
  },
  removeItem(name) {
    try {
      localStorage.removeItem(name)
    } catch {
      // Nothing stored.
    }
  },
}

export const useAuthStore = create<AuthState>()(
  persist(
    immer((_set, get) => ({
      session: null,
      staff: null,

      async login({ identifier, password }) {
        const result = await request<Session>('/api/auth/staff/login', undefined, 'POST', { email: identifier, password })
        if (result.staff.role === 'AGENT' && !result.staff.agent) {
          throw new UserFacingError('Akun ini belum punya profil agent. Hubungi Admin untuk melengkapinya.')
        }
        setSession(result)
      },

      signOut() {
        const refreshToken = get().session?.refreshToken
        setSession(null)
        dismissToast()
        if (refreshToken) {
          void apiFetch(`${apiOrigin()}/api/auth/staff/logout`, { method: 'POST', body: { refreshToken } }).catch(() => {
            // The token expires on its own after 7 days.
          })
        }
      },
    })),
    {
      name: SESSION_KEY,
      version: 1,
      storage,
      partialize: (state): Persisted => ({ session: state.session }),
      // Version 0 already holds a session; only the wrapper around it changed.
      migrate: (persisted) => persisted as Persisted,
      // Runs on load and on every rehydrate (another tab changed the session).
      merge: (persisted, current) => {
        const stored = (persisted as Persisted | undefined)?.session
        const session = !valid(stored) ? null : stored.token === current.session?.token ? current.session : stored
        return { ...current, session, staff: keepStaff(current.staff, session) }
      },
    },
  ),
)

function keepStaff(previous: Staff | null, session: Session | null) {
  if (!session) return null
  return previous?.id === session.staff.id ? previous : session.staff
}

/** Replaces the session (login, refresh, sign-out). Also used by tests to sign someone in. */
export function setSession(next: Session | null) {
  useAuthStore.setState((state) => {
    state.staff = keepStaff(state.staff, next)
    state.session = next
  })
}

// ── Keeping the access token fresh ─────────────────────────────────────────────

let timer: ReturnType<typeof setTimeout> | undefined
let inflight: Promise<string | null> | null = null

/** Longest delay setTimeout accepts (~24.8 days); a longer one overflows and fires at once. */
const MAX_DELAY_MS = 2 ** 31 - 1

/** Runs `task` after `ms`, re-checking in steps when the delay is longer than setTimeout allows. */
function after(ms: number, task: () => void) {
  if (ms <= MAX_DELAY_MS) {
    timer = setTimeout(task, Math.max(0, ms))
    return
  }
  timer = setTimeout(() => schedule(useAuthStore.getState().session), MAX_DELAY_MS)
}

/** Renews shortly before the access token expires: a minute early, or halfway for a short-lived one. */
function schedule(session: Session | null) {
  clearTimeout(timer)
  if (!session) return
  const remaining = time(session.expiresAt) - Date.now()
  if (!session.refreshToken) {
    // Nothing to renew with: the session ends with its access token.
    if (Number.isFinite(remaining)) after(remaining, () => setSession(null))
    return
  }
  const wait = Number.isFinite(remaining) ? Math.max(0, remaining - Math.min(60_000, remaining / 2)) : 0
  after(wait, () => {
    refreshSession().catch(() => {
      timer = setTimeout(() => schedule(useAuthStore.getState().session), RETRY_MS)
    })
  })
}

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  return locks ? locks.request(LOCK_NAME, task) : task()
}

/**
 * Gets a fresh access token. Resolves null when the session has ended (signed out elsewhere,
 * refresh token expired or revoked); rejects on a network failure, which keeps the session.
 * Concurrent callers share one refresh.
 */
export function refreshSession(): Promise<string | null> {
  inflight ??= withLock(async () => {
    const mine = useAuthStore.getState().session
    // Another tab may have refreshed (or signed out) while this one waited for the lock.
    await useAuthStore.persist.rehydrate()
    const stored = useAuthStore.getState().session
    if (!stored || (mine && stored.staff.id !== mine.staff.id)) return stored?.token ?? null
    if (stored.token !== mine?.token && time(stored.expiresAt) - Date.now() > 60_000) return stored.token
    if (!stored.refreshToken) {
      setSession(null)
      return null
    }
    try {
      const { data } = await apiFetch<{ data: Session }>(`${apiOrigin()}/api/auth/staff/refresh`, {
        method: 'POST',
        body: { refreshToken: stored.refreshToken },
      })
      setSession(data)
      return data.token
    } catch (error) {
      const status = (error as { status?: number }).status
      // 400/401: the refresh token is expired, revoked or unknown, so the session is over.
      if (status === 400 || status === 401) {
        setSession(null)
        return null
      }
      throw error
    }
  }).finally(() => {
    inflight = null
  })
  return inflight
}

// Every change of session, whatever caused it, updates the token sent to the backend and the
// refresh timer.
useAuthStore.subscribe((state, previous) => {
  if (state.session === previous.session) return
  setAuthToken(state.session?.token ?? null)
  schedule(state.session)
})
setAuthToken(useAuthStore.getState().session?.token ?? null)
setTokenRefresher(refreshSession)
setUnauthorizedHandler(() => useAuthStore.getState().signOut())

function onStorage(event: StorageEvent) {
  if (event.key === SESSION_KEY || event.key === null) void useAuthStore.persist.rehydrate()
}

/** Called once on page load: starts renewing the restored session and follows other tabs. */
export function startAuthSession() {
  try {
    // Sessions used to live in sessionStorage; drop that copy.
    sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Storage blocked: nothing to clean up.
  }
  schedule(useAuthStore.getState().session)
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
