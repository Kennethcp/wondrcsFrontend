import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MAX_VERIFY_ATTEMPTS, type ConsoleActions } from '../hooks/useAgentConsole'
import { ActiveCallPage } from '../pages/ActiveCallPage'
import type { CallSession, DebitCard } from '../types'
import { cardsMatching } from '../utilities/cardVerification'
import { call } from './callFixture'

const cards: DebitCard[] = [
  { id: '1', name: 'Kartu debit', maskedNumber: '5264-****-****-4321', maskedAccountNumber: '******7781', art: 'orange', status: 'ACTIVE' },
  { id: '2', name: 'Kartu kredit', maskedNumber: '5264-****-****-8890', maskedAccountNumber: '******7781', art: 'orange', status: 'ACTIVE' },
  { id: '3', name: 'Kartu debit', maskedNumber: '5264-****-****-1111', maskedAccountNumber: '******2222', art: 'orange', status: 'BLOCKED' },
]
const verified: CallSession = {
  ...call, verified: true, cards, cardsLoadStatus: 'ready', attempts: [{ ok: false }, { ok: true }],
}

const done = () => vi.fn(async () => true)
let actions: ConsoleActions
let user: ReturnType<typeof userEvent.setup>

function renderPage(session: CallSession) {
  render(<ActiveCallPage audioReady call={session} durationSeconds={100} tickets={[]} actions={actions} notify={vi.fn()} />)
}
const proof = (name: 'Nomor rekening' | 'Nomor kartu') => screen.getByRole('textbox', { name })
const blockButton = () => screen.getByRole('button', { name: 'Verifikasi & blokir kartu' })

beforeEach(() => {
  user = userEvent.setup()
  const names = ['toggleMute', 'toggleHold', 'reconnectAudio', 'end', 'verify', 'reloadCards', 'block', 'reportFraud', 'setNotes', 'saveNotes', 'createTicket']
  actions = Object.fromEntries(names.map((name) => [name, done()])) as unknown as ConsoleActions
})
afterEach(cleanup)

it('mencocokkan hanya digit terakhir yang terlihat dan menolak masukan yang bukan 4 digit', () => {
  expect(cardsMatching(cards, 'card', '4321').map((card) => card.id)).toEqual(['1'])
  expect(cardsMatching(cards, 'account', '7781').map((card) => card.id)).toEqual(['1', '2'])
  expect(cardsMatching(cards, 'card', '7781')).toEqual([])
  expect(cardsMatching(cards, 'card', '321')).toEqual([])
  expect(cardsMatching(cards, 'card', '')).toEqual([])
  expect(cardsMatching([{ ...cards[0], maskedAccountNumber: undefined }], 'account', '7781')).toEqual([])
})

it('mengunci verifikasi tambahan dan aksi tamu sebelum identitas terverifikasi', () => {
  renderPage(call)
  expect(screen.getByRole('heading', { name: 'Verifikasi identitas tamu' })).toBeVisible()
  expect(screen.getByText('Terkunci', { exact: true })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Blokir kartu instan' })).not.toBeInTheDocument()
})

it('tidak menampilkan nomor kartu tamu dan membuka verifikasi tambahan saat blokir kartu dipilih', async () => {
  renderPage(verified)
  expect(screen.getByText(`percobaan 2 dari ${MAX_VERIFY_ATTEMPTS}`, { exact: false })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Verifikasi tambahan' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Blokir kartu instan' }))
  expect(screen.getByRole('heading', { name: 'Verifikasi tambahan' })).toBeVisible()
  expect(document.body).not.toHaveTextContent(/4321|8890|7781/)
  expect(blockButton()).toBeDisabled()

  await user.click(screen.getByRole('button', { name: 'Batal' }))
  expect(screen.queryByRole('heading', { name: 'Verifikasi tambahan' })).not.toBeInTheDocument()
})

it('nomor kartu saja cukup untuk memblokir kartu itu', async () => {
  renderPage({ ...verified, caller: { ...verified.caller, category: 'BLOCK_CARD' } })
  await user.type(proof('Nomor kartu'), '9999')
  await user.click(screen.getByRole('button', { name: 'Cocokkan nomor kartu' }))
  expect(screen.getByText(/Nomor kartu tidak cocok/)).toBeVisible()
  expect(blockButton()).toBeDisabled()

  await user.clear(proof('Nomor kartu'))
  await user.type(proof('Nomor kartu'), '4321{Enter}')
  await user.click(blockButton())
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Blokir sekarang' }))
  expect(actions.block).toHaveBeenCalledExactlyOnceWith('1', 'LOST')
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Verifikasi tambahan' })).not.toBeInTheDocument())
})

it('nomor rekening saja cukup, lalu agent memilih kartu di rekening itu', async () => {
  renderPage({ ...verified, caller: { ...verified.caller, category: 'BLOCK_CARD' } })
  await user.type(proof('Nomor rekening'), '7781{Enter}')
  expect(blockButton()).toBeDisabled()
  await user.click(screen.getByRole('radio', { name: /8890/ }))
  await user.click(blockButton())
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Blokir sekarang' }))
  expect(actions.block).toHaveBeenCalledExactlyOnceWith('2', 'LOST')
})

it('kartu yang sudah diblokir dan transaksi contoh tidak membuka tombol blokir', async () => {
  renderPage({ ...verified, caller: { ...verified.caller, category: 'BLOCK_CARD' } })
  for (const box of screen.getAllByRole('checkbox')) await user.click(box)
  await user.type(proof('Nomor kartu'), '1111{Enter}')
  expect(screen.getByText('Nomor cocok, tetapi kartunya sudah diblokir.')).toBeVisible()
  expect(blockButton()).toBeDisabled()
})

it.each(['GUEST', 'AUTHENTICATED'] as const)('menampilkan panggilan %s sebagai pop-up yang bisa dibesarkan dan dikecilkan', async (mode) => {
  renderPage({ ...verified, caller: { ...verified.caller, mode } })
  expect(screen.getByRole('timer', { name: 'Durasi panggilan' })).toHaveTextContent('01:40')
  expect(screen.queryByRole('button', { name: 'Tahan' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Besarkan pop-up panggilan' }))
  await user.click(screen.getByRole('button', { name: 'Tahan' }))
  expect(actions.toggleHold).toHaveBeenCalledOnce()
  await user.click(screen.getByRole('button', { name: 'Kecilkan pop-up panggilan' }))
  await user.click(screen.getByRole('button', { name: 'Akhiri' }))
  expect(actions.end).toHaveBeenCalledOnce()
})

it('pop-up bisa digeser dengan pointer dan tombol panah tanpa keluar layar', () => {
  renderPage(verified)
  const bar = screen.getByRole('region', { name: 'Panggilan aktif' })
  const area = bar.closest('.fixed') as HTMLElement
  const spacers = () => [area.firstElementChild, area.children[1].firstElementChild].map((el) => Number((el as HTMLElement).style.flexGrow))
  vi.spyOn(area, 'clientWidth', 'get').mockReturnValue(1400)
  vi.spyOn(area, 'clientHeight', 'get').mockReturnValue(856)
  vi.spyOn(bar.parentElement as HTMLElement, 'offsetWidth', 'get').mockReturnValue(400)
  vi.spyOn(bar.parentElement as HTMLElement, 'offsetHeight', 'get').mockReturnValue(56)
  bar.setPointerCapture = vi.fn()
  expect(spacers()).toEqual([1, 0.5])

  fireEvent.pointerDown(bar, { button: 0, clientX: 700, clientY: 800, pointerId: 1 })
  fireEvent.pointerMove(bar, { clientX: 450, clientY: 400, pointerId: 1 })
  expect(spacers()).toEqual([0.5, 0.25])
  fireEvent.pointerMove(bar, { clientX: -5000, clientY: 9000, pointerId: 1 })
  expect(spacers()).toEqual([1, 0])
  fireEvent.pointerUp(bar, { pointerId: 1 })
  fireEvent.pointerMove(bar, { clientX: 700, clientY: 400, pointerId: 1 })
  expect(spacers()).toEqual([1, 0])

  fireEvent.keyDown(screen.getByRole('button', { name: 'Geser pop-up panggilan' }), { key: 'ArrowRight' })
  expect(spacers()).toEqual([1, 0.1])
})
