import { useAudioLevelsStore } from '../stores/audioLevelsStore'

export type { AudioLevels } from '../stores/audioLevelsStore'

export function pushAudioLevels(agent: number, customer: number) {
  useAudioLevelsStore.getState().push(agent, customer)
}

export function resetAudioLevels() {
  useAudioLevelsStore.getState().reset()
}

export function useAudioLevels() {
  return useAudioLevelsStore((state) => state.levels)
}
