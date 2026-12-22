import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

export type AudioLevels = { agent: number; customer: number }

const DECAY = 0.8

type AudioLevelsState = {
  levels: AudioLevels
  push: (agent: number, customer: number) => void
  reset: () => void
}

/** Mic readings are kept in memory and updated only for audio-meter subscribers. */
export const useAudioLevelsStore = create<AudioLevelsState>()(immer((set) => ({
  levels: { agent: 0, customer: 0 },
  push: (agent, customer) => set((draft) => {
    draft.levels.agent = Math.max(agent, Math.floor(draft.levels.agent * DECAY))
    draft.levels.customer = Math.max(customer, Math.floor(draft.levels.customer * DECAY))
  }),
  reset: () => set((draft) => {
    draft.levels.agent = 0
    draft.levels.customer = 0
  }),
})))
