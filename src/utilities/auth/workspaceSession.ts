// The staff session: kept in localStorage so it survives refreshes, new tabs and a browser
// restart, and renewed with the rotating refresh token (POST /api/auth/staff/refresh)
// before the 15-minute access token runs out.
//
// The backend treats a reused refresh token as theft and revokes every session of that staff
// member, so only one tab refreshes at a time (Web Locks), and every tab picks up what another
// tab stored (the `storage` event).

import { apiOrigin, setAuthToken, setTokenRefresher } from '../../api/http'
import { apiFetch } from '../api/apiFetch'
import type { Session } from '../api/staffApi'
import { useAuthStore } from '../../stores/authStore'
import { useCallLocationsStore } from '../../stores/callLocationsStore'

const key = 'callcs.workspace-session'
const lockName = 'callcs.session-refresh'
/** Retry interval when a timed refresh fails on the network (the session stays signed in). */
const retryMs = 30_000

const currentSession = () => useAuthStore.getState().session
let timer: number | undefined
let inflight: Promise<string | null> | null = null
const listeners = new Set<(session: Session | null) => void>()

const time = (value: string | undefined) => (value ? Date.parse(value) : Number.NaN)

function valid(session: Session | null | undefined): session is Session {
  if (!session || typeof session.token !== 'string' || !session.token) return false
  if (!session.staff || !['AGENT', 'SUPERVISOR', 'ADMIN'].includes(session.staff.role)) return false
  const now = Date.now()
  // Usable while either the access token or the refresh token is still alive.
  return time(session.expiresAt) > now || (Boolean(session.refreshToken) && time(session.refreshExpiresAt) > now)
}

function read(): Session | null {
  try {
    const raw = localStorage.getItem(key)
    const session = raw ? (JSON.parse(raw) as Session) : null
    return valid(session) ? session : null
  } catch {
    // Invalid data or blocked storage: sign in again.
    return null
  }
}

function write(session: Session | null, replaceWorkspace = false) {
  setAuthToken(session?.token ?? null)
  useAuthStore.getState().setSession(session, replaceWorkspace)
  // Customer locations belong to the agent who took the calls, for as long as they are signed in.
  const { staffId, clearLocations } = useCallLocationsStore.getState()
  if (staffId !== null && staffId !== session?.staff.id) clearLocations()
  try {
    if (session) localStorage.setItem(key, JSON.stringify(session))
    else localStorage.removeItem(key)
  } catch {
    // The in-memory session still works if the browser blocks storage.
  }
  schedule()
}

function notify(session: Session | null) {
  listeners.forEach((listener) => listener(session))
}

/** Takes over a session another tab (or a refresh) produced and tells the app about it. */
function adopt(session: Session | null) {
  write(session)
  notify(session)
}

/** Renews shortly before the access token expires: a minute early, or halfway for a short-lived one. */
function schedule() {
  window.clearTimeout(timer)
  const current = currentSession()
  if (!current) return
  const remaining = time(current.expiresAt) - Date.now()
  if (!current.refreshToken) {
    // Nothing to renew with: the session ends with its access token.
    if (Number.isFinite(remaining)) timer = window.setTimeout(() => adopt(null), Math.max(0, remaining))
    return
  }
  const wait = Number.isFinite(remaining) ? Math.max(0, remaining - Math.min(60_000, remaining / 2)) : 0
  timer = window.setTimeout(() => {
    refreshWorkspaceSession().catch(() => {
      timer = window.setTimeout(schedule, retryMs)
    })
  }, wait)
}

function withLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  return locks ? locks.request(lockName, task) : task()
}

/**
 * Gets a fresh access token. Resolves null when the session has ended (signed out elsewhere,
 * refresh token expired or revoked); rejects on a network failure, which keeps the session.
 * Concurrent callers share one refresh.
 */
export function refreshWorkspaceSession(): Promise<string | null> {
  inflight ??= withLock(async () => {
    // Another tab may have refreshed (or signed out) while this one waited for the lock.
    const stored = read()
    const current = currentSession()
    if (!stored || (current && stored.staff.id !== current.staff.id)) {
      adopt(stored)
      return stored?.token ?? null
    }
    if (stored.token !== current?.token && time(stored.expiresAt) - Date.now() > 60_000) {
      adopt(stored)
      return stored.token
    }
    if (!stored.refreshToken) {
      adopt(null)
      return null
    }
    try {
      const { data } = await apiFetch<{ data: Session }>(`${apiOrigin()}/api/auth/staff/refresh`, {
        method: 'POST',
        body: { refreshToken: stored.refreshToken },
      })
      adopt(data)
      return data.token
    } catch (error) {
      const status = (error as { status?: number }).status
      // 400/401: the refresh token is expired, revoked or unknown, so the session is over.
      if (status === 400 || status === 401) {
        adopt(null)
        return null
      }
      throw error
    }
  }).finally(() => {
    inflight = null
  })
  return inflight
}

/** Restores the saved session on page load and starts renewing it. */
export function restoreWorkspaceSession(): Session | null {
  try {
    // Sessions used to live in sessionStorage; drop that copy.
    sessionStorage.removeItem(key)
  } catch {
    // Storage blocked: nothing to clean up.
  }
  setTokenRefresher(refreshWorkspaceSession)
  const session = read()
  write(session, true)
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return
    adopt(read())
  })
  return session
}

/** Stores the session right after login. */
export function saveWorkspaceSession(session: Session | null) {
  setTokenRefresher(refreshWorkspaceSession)
  write(session, true)
}

/** Signs out: revokes the refresh token on the backend (best effort) and forgets the session. */
export function signOutWorkspace() {
  const refreshToken = currentSession()?.refreshToken
  write(null)
  if (refreshToken) {
    void apiFetch(`${apiOrigin()}/api/auth/staff/logout`, { method: 'POST', body: { refreshToken } }).catch(() => {
      // The token expires on its own after 7 days.
    })
  }
}

/** Called when the session changes outside this tab's own login or logout. */
export function onWorkspaceSessionChange(listener: (session: Session | null) => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
