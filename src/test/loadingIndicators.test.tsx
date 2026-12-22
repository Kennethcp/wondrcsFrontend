import { act, render, renderHook, screen, waitFor } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DataNotice } from '../components/molecules/DataNotice'
import { GuestVerificationCard } from '../components/organisms/call/GuestVerificationCard'
import { IncomingCallModal } from '../components/organisms/call/IncomingCallModal'
import { AssignTicketModal } from '../components/organisms/escalation/AssignTicketModal'
import { useResource } from '../hooks/useResource'
import type { EscalationTicket } from '../types'
import { call } from './callFixture'

let user: ReturnType<typeof userEvent.setup>
let load: ReturnType<typeof vi.fn<(signal: AbortSignal) => Promise<string>>>
let complete: ((value: string) => void) | undefined

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount' | 'rerender'> | undefined
let unmountHook: (() => void) | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  unmountHook = undefined
  user = userEvent.setup()
  load = vi.fn()
  complete = undefined
})

afterEach(() => {
  view?.unmount()
  unmountHook?.()
  testContainer.remove()
  complete?.('baru')
  load.mockReset()
})

it('menampilkan loading saat memuat ulang data tanpa membuang hasil sebelumnya', async () => {
  load.mockResolvedValueOnce('lama').mockImplementationOnce(() =>
    new Promise<string>((resolve) => { complete = resolve }),
  )
  const { result, unmount } = renderHook(() => useResource('test-resource', load), { container: testContainer })
  unmountHook = unmount
  await waitFor(() => expect(result.current.data).toBe('lama'))
  expect(result.current.loading).toBe(false)
  act(() => result.current.reload())
  expect(result.current.loading).toBe(true)
  expect(result.current.data).toBe('lama')
  await act(async () => complete?.('baru'))
  expect(result.current.loading).toBe(false)
  expect(result.current.data).toBe('baru')
})

it('menampilkan loading ketika pengguna mencoba kembali setelah request gagal', () => {
  view = render(<DataNotice loading error="Gagal sebelumnya" onRetry={vi.fn()} what="tiket" />, { container: testContainer })
  expect(screen.getByRole('status')).toHaveTextContent('Memuat tiket…')
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
  expect(screen.queryByRole('button', { name: 'Coba lagi' })).not.toBeInTheDocument()
})

it('mengunci tombol jawaban panggilan saat request sedang berjalan', async () => {
  const onAnswer = vi.fn()
  const onReject = vi.fn()
  const props = { caller: call.caller, secondsLeft: 15, waitSeconds: 20, onAnswer, onReject }
  view = render(<IncomingCallModal {...props} pendingAction="answer" />, { container: testContainer })
  const { rerender } = view
  expect(screen.getByRole('button', { name: 'Menjawab…' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Tolak' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Menjawab…' }))
  expect(onAnswer).not.toHaveBeenCalled()
  rerender(<IncomingCallModal {...props} />)
  expect(screen.getByRole('button', { name: 'Jawab' })).toBeEnabled()
})

it('mengunci form verifikasi selama pencocokan identitas', async () => {
  view = render(<GuestVerificationCard call={call} onVerify={vi.fn()} pending />, { container: testContainer })
  const { rerender } = view
  expect(screen.getByRole('button', { name: 'Memverifikasi…' })).toBeDisabled()
  expect(screen.getByRole('textbox', { name: 'Nomor HP terdaftar' })).toBeDisabled()
  rerender(<GuestVerificationCard call={call} onVerify={vi.fn()} />)
  expect(screen.getByRole('button', { name: 'Verifikasi' })).toBeDisabled()
  await user.type(screen.getByRole('textbox', { name: 'Nomor HP terdaftar' }), '081200000001')
  await user.type(screen.getByRole('textbox', { name: 'Tanggal lahir' }), '28021990')
  await user.type(screen.getByRole('textbox', { name: 'Nama ibu kandung' }), 'Ibu Uji')
  expect(screen.getByRole('button', { name: 'Verifikasi' })).toBeEnabled()
})

it('menampilkan loading daftar agent dan proses penugasan tiket supervisor', () => {
  const ticket: EscalationTicket = { id: 'T-1', category: 'GENERAL', subject: 'Tiket uji', status: 'CREATED', dueAt: Date.now() }
  const props = { ticket, agents: [], onConfirm: vi.fn(), onClose: vi.fn() }
  view = render(<AssignTicketModal {...props} agentsLoading />, { container: testContainer })
  const { rerender } = view
  expect(screen.getByRole('status')).toHaveTextContent('Memuat daftar agent…')
  expect(screen.getByRole('button', { name: 'Tugaskan' })).toBeDisabled()
  rerender(<AssignTicketModal {...props} pending />)
  expect(screen.getByRole('button', { name: 'Memproses penugasan…' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Batal' })).toBeDisabled()
})
