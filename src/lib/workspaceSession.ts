import { setAuthToken } from '../api/http'
import type { Session } from './staffApi'

const key = 'callcs.workspace-session'

export function saveWorkspaceSession(session: Session | null) {
  setAuthToken(session?.token ?? null)
  try {
    if (session) {
      sessionStorage.setItem(key, JSON.stringify(session))
    } else {
      sessionStorage.removeItem(key)
    }
  } catch {
    // The in-memory session still works if the browser blocks storage.
  }
}

export function restoreWorkspaceSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const session = JSON.parse(raw) as Session
    const expiresAt = Date.parse(session?.expiresAt)
    if (
      typeof session?.token === 'string' && session.token &&
      Number.isFinite(expiresAt) && expiresAt > Date.now() &&
      session.staff && ['AGENT', 'SUPERVISOR', 'ADMIN'].includes(session.staff.role)
    ) {
      return session
    }
  } catch {
    // Invalid data or unavailable storage requires sign-in.
  }
  saveWorkspaceSession(null)
  return null
}
