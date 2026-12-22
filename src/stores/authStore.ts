import { create } from 'zustand'
import type { Session } from '../utilities/api/staffApi'

type AuthState = {
  session: Session | null
  /** Stable workspace identity so a token rotation never reconnects an active call. */
  workspaceSession: Session | null
  setSession: (session: Session | null, replaceWorkspace?: boolean) => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  session: null,
  workspaceSession: null,
  setSession: (session, replaceWorkspace = false) => set((state) => ({
    session,
    workspaceSession: !replaceWorkspace && session && state.workspaceSession?.staff.id === session.staff.id && state.workspaceSession.staff.role === session.staff.role
      ? state.workspaceSession
      : session,
  })),
}))
