// The short confirmation message at the bottom of the screen ("Catatan disimpan").
// Any page calls notify() directly instead of receiving a notify prop; <ToastOutlet />
// in each workspace shows the message.

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

/** How long a message stays on screen. */
export const TOAST_MS = 2800

type ToastState = { message: string | null }

export const useToastStore = create<ToastState>()(immer(() => ({ message: null as string | null })))

let timer: ReturnType<typeof setTimeout> | undefined

/** Shows a message; a newer message replaces the current one and restarts the timer. */
export function notify(message: string) {
  clearTimeout(timer)
  useToastStore.setState((state) => {
    state.message = message
  })
  timer = setTimeout(dismissToast, TOAST_MS)
}

export function dismissToast() {
  clearTimeout(timer)
  useToastStore.setState((state) => {
    state.message = null
  })
}
