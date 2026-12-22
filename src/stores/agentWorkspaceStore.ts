import { createStore } from 'zustand/vanilla'
import { immer } from 'zustand/middleware/immer'
import type { Availability, Session } from '../utilities/api/staffApi'
import type { CallSession } from '../types'

type AgentWorkspaceState = {
  availability: Availability
  statusSince: number
  call: CallSession | null
  audioReady: boolean
  setCall: (call: CallSession | null) => void
  patchCall: (uuid: string, patch: Partial<CallSession>) => void
  setAgent: (availability: Availability, changedAt: string) => void
  setAudioReady: (ready: boolean) => void
}

/** One in-memory store per mounted Agent workspace, shared by its pages and socket callbacks. */
export function createAgentWorkspaceStore(staff: Session['staff']) {
  return createStore<AgentWorkspaceState>()(immer((set) => ({
    availability: staff.agent?.availability ?? 'OFFLINE',
    statusSince: staff.agent?.statusChangedAt ? Date.parse(staff.agent.statusChangedAt) : Date.now(),
    call: null,
    audioReady: false,
    setCall: (call) => set((draft) => { draft.call = call }),
    patchCall: (uuid, patch) => set((draft) => {
      if (draft.call?.uuid === uuid) Object.assign(draft.call, patch)
    }),
    setAgent: (availability, changedAt) => set((draft) => {
      draft.availability = availability
      draft.statusSince = Date.parse(changedAt)
      if (availability === 'AVAILABLE' && draft.call?.phase === 'wrapUp') draft.call = null
    }),
    setAudioReady: (ready) => set((draft) => { draft.audioReady = ready }),
  })))
}
