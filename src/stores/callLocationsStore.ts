import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import type { CallLocation } from '../utilities/location'

const MAX_CALLS = 200

type CallLocationsState = {
  staffId: number | null
  /** Last shared location by call UUID. */
  locations: Record<string, CallLocation>
  saveLocation: (staffId: number, callUuid: string, location: CallLocation) => void
  clearLocations: () => void
}

/**
 * Caller locations this agent received. The backend sends them once over the call socket and never
 * returns them over REST, so this browser is the only source for the call history. They are
 * customer data: `workspaceSession` clears them when the session ends or another staff member signs in.
 */
export const useCallLocationsStore = create<CallLocationsState>()(persist(
  immer((set) => ({
    staffId: null,
    locations: {},
    saveLocation: (staffId, callUuid, location) => {
      // Another tab may have stored a location since this one loaded.
      void useCallLocationsStore.persist.rehydrate()
      set((draft) => {
        if (draft.staffId !== staffId) draft.locations = {}
        draft.staffId = staffId
        draft.locations[callUuid] = location
        const oldest = Object.entries(draft.locations).sort(([, a], [, b]) => b.sharedAt - a.sharedAt).slice(MAX_CALLS)
        for (const [uuid] of oldest) delete draft.locations[uuid]
      })
    },
    clearLocations: () => set((draft) => {
      draft.staffId = null
      draft.locations = {}
    }),
  })),
  {
    name: 'callcs.call-locations',
    partialize: ({ staffId, locations }) => ({ staffId, locations }),
  },
))
