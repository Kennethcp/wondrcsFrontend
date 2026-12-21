// One clock for the whole app. Components subscribe through useNow(resolutionMs) and only
// re-render when the time at their resolution changes: a call timer every second, the
// "today" statistics of a page once a minute. The interval runs only while something
// subscribes, so it also follows fake timers in tests.

import { useEffect } from 'react'
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

type ClockState = { now: number }

export const useClockStore = create<ClockState>()(immer(() => ({ now: Date.now() })))

const TICK_MS = 1000
let subscribers = 0
let timer: ReturnType<typeof setInterval> | undefined

const tick = () =>
  useClockStore.setState((state) => {
    state.now = Date.now()
  })

function start() {
  subscribers += 1
  if (subscribers > 1) return
  tick()
  timer = setInterval(tick, TICK_MS)
}

function stop() {
  subscribers -= 1
  if (subscribers > 0) return
  clearInterval(timer)
  timer = undefined
}

/**
 * Current time, rounded down to `resolutionMs`. The component re-renders only when that
 * rounded value changes, so `useNow(60_000)` costs one render a minute instead of sixty.
 */
export function useNow(resolutionMs = TICK_MS) {
  useEffect(() => {
    start()
    return stop
  }, [])
  return useClockStore((state) => state.now - (state.now % resolutionMs))
}
