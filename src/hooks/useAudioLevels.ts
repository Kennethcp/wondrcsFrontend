import { useSyncExternalStore } from 'react'

// Live mic levels of the current call (0–100), fed by VoiceEngine.onLevels every ~60 ms.
// Kept outside React state so only the meters re-render, not the whole console.

export type AudioLevels = { agent: number; customer: number }

const SILENT: AudioLevels = { agent: 0, customer: 0 }
/** Share of the previous level kept per tick, so peaks fall off smoothly instead of flickering. */
const DECAY = 0.8

let levels = SILENT
const listeners = new Set<() => void>()

function emit(next: AudioLevels) {
  if (next.agent === levels.agent && next.customer === levels.customer) return
  levels = next
  listeners.forEach((listener) => listener())
}

export function pushAudioLevels(agent: number, customer: number) {
  emit({
    agent: Math.max(agent, Math.floor(levels.agent * DECAY)),
    customer: Math.max(customer, Math.floor(levels.customer * DECAY)),
  })
}

export function resetAudioLevels() {
  emit(SILENT)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useAudioLevels() {
  return useSyncExternalStore(subscribe, () => levels)
}
