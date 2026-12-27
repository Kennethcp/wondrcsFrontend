import { act, cleanup, render, renderHook, screen } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AudioReadinessCard } from '../components/organisms/home'
import { useIncomingCallAlert } from '../hooks/useIncomingCallAlert'
import { playRingtone } from '../utilities/audio/ringtone'

const stopRingtone = vi.hoisted(() => vi.fn())
vi.mock('../utilities/audio/ringtone', () => ({ playRingtone: vi.fn(() => stopRingtone) }))

const shown: { title: string; body?: string; close: () => void; onclick?: () => void }[] = []
class FakeNotification {
  static permission: NotificationPermission = 'granted'
  static requestPermission = vi.fn(async () => (FakeNotification.permission = 'granted'))
  close = vi.fn()
  title: string
  body?: string
  constructor(title: string, options?: NotificationOptions) {
    this.title = title
    this.body = options?.body
    shown.push(this)
  }
}

beforeEach(() => {
  shown.length = 0
  stopRingtone.mockReset()
  vi.mocked(playRingtone).mockClear()
  FakeNotification.permission = 'granted'
  vi.stubGlobal('Notification', FakeNotification)
  document.title = 'wondr Agent Dashboard'
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const ring = (uuid: string | null) => renderHook(({ id }) => useIncomingCallAlert(id, 'Blokir kartu · Tamu'), { initialProps: { id: uuid } })

it('berdering dan mengubah judul selama panggilan masuk, lalu berhenti', () => {
  vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  const view = ring(null)
  expect(playRingtone).not.toHaveBeenCalled()

  view.rerender({ id: 'CALL-1' })
  view.rerender({ id: 'CALL-1' })
  expect(playRingtone).toHaveBeenCalledOnce()
  expect(document.title).toBe('Panggilan masuk · Blokir kartu · Tamu')
  expect(shown).toHaveLength(0)

  view.rerender({ id: null })
  expect(stopRingtone).toHaveBeenCalledOnce()
  expect(document.title).toBe('wondr Agent Dashboard')
})

it('menampilkan satu notifikasi saat agent berpindah tab dan menutupnya setelah dering berhenti', () => {
  const focus = vi.spyOn(document, 'hasFocus').mockReturnValue(true)
  const view = ring('CALL-1')
  focus.mockReturnValue(false)
  act(() => { window.dispatchEvent(new Event('blur')) })
  act(() => { document.dispatchEvent(new Event('visibilitychange')) })
  expect(shown).toHaveLength(1)
  expect(shown[0]).toMatchObject({ title: 'Panggilan masuk', body: 'Blokir kartu · Tamu' })
  view.rerender({ id: null })
  expect(shown[0].close).toHaveBeenCalled()
})

it('tetap berdering tanpa notifikasi jika izin ditolak', () => {
  FakeNotification.permission = 'denied'
  vi.spyOn(document, 'hasFocus').mockReturnValue(false)
  ring('CALL-1')
  expect(playRingtone).toHaveBeenCalledOnce()
  expect(shown).toHaveLength(0)
})

it('meminta izin notifikasi hanya setelah agent menekan Aktifkan', async () => {
  FakeNotification.permission = 'default'
  render(<AudioReadinessCard />)
  expect(FakeNotification.requestPermission).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Aktifkan notifikasi panggilan' }))
  expect(FakeNotification.requestPermission).toHaveBeenCalledOnce()
  expect(await screen.findByText('Aktif')).toBeVisible()
})
