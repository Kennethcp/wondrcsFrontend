import { act, render, screen } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Ticker } from '../components/atoms'
import { ToastOutlet } from '../components/molecules'
import { useNow } from '../stores/clockStore'
import { dismissToast, notify, TOAST_MS, useToastStore } from '../stores/toastStore'

let view: ReturnType<typeof render> | undefined

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 19, 12, 0, 0))
  view = undefined
})

afterEach(() => {
  view?.unmount()
  dismissToast()
})

it('notify menampilkan pesan lalu menghilangkannya setelah beberapa detik', () => {
  view = render(<ToastOutlet />)
  act(() => notify('Catatan disimpan'))
  expect(screen.getByRole('status')).toHaveTextContent('Catatan disimpan')

  // A newer message replaces the current one and restarts the timer.
  act(() => vi.advanceTimersByTime(TOAST_MS - 100))
  act(() => notify('Mini-Ticket dibuat'))
  act(() => vi.advanceTimersByTime(TOAST_MS - 100))
  expect(screen.getByRole('status')).toHaveTextContent('Mini-Ticket dibuat')

  act(() => vi.advanceTimersByTime(200))
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(useToastStore.getState().message).toBeNull()
})

it('hanya bagian dalam Ticker yang render ulang setiap detik', () => {
  const renders = { page: 0, timer: 0 }
  function Page() {
    renders.page += 1
    const minute = useNow(60_000)
    return (
      <>
        <p>menit {new Date(minute).getMinutes()}</p>
        <Ticker>{(now) => {
          renders.timer += 1
          return <p>detik {new Date(now).getSeconds()}</p>
        }}</Ticker>
      </>
    )
  }

  view = render(<Page />)
  const pageAfterMount = renders.page
  const timerAfterMount = renders.timer
  // One act per second: React would batch several ticks inside one act into a single render.
  for (let second = 0; second < 5; second += 1) act(() => vi.advanceTimersByTime(1_000))
  expect(screen.getByText('detik 5')).toBeInTheDocument()
  expect(renders.timer - timerAfterMount).toBe(5)
  expect(renders.page).toBe(pageAfterMount)

  for (let second = 5; second < 60; second += 1) act(() => vi.advanceTimersByTime(1_000))
  expect(screen.getByText('menit 1')).toBeInTheDocument()
  expect(renders.page).toBe(pageAfterMount + 1)
})
