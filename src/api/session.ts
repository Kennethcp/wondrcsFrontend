import { setAuthToken } from './http'
import type { ApiStaffSession } from './types'

// The signed-in staff session. "Ingat saya" keeps it in localStorage, otherwise
// only for this browser tab (sessionStorage). The token is dropped once it expires.

const KEY = 'wondr-cs.staff-session'

export type StaffSession = Pick<ApiStaffSession, 'token' | 'expiresAt' | 'staff'>

function read(storage: Storage): StaffSession | null {
  try {
    const raw = storage.getItem(KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as StaffSession
    if (!session.token || Date.parse(session.expiresAt) <= Date.now()) {
      storage.removeItem(KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

/** The saved session, if still valid; also arms the HTTP client with its token. */
export function restoreSession(): StaffSession | null {
  const session = read(sessionStorage) ?? read(localStorage)
  setAuthToken(session?.token ?? null)
  return session
}

export function saveSession(session: StaffSession, remember: boolean) {
  clearSession()
  const value: StaffSession = { token: session.token, expiresAt: session.expiresAt, staff: session.staff }
  ;(remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(value))
  setAuthToken(session.token)
}

export function clearSession() {
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
  setAuthToken(null)
}
