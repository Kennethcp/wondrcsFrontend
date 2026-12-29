import { cleanup, fireEvent, render, screen, within } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { MAX_VERIFY_ATTEMPTS, type ConsoleActions } from '../hooks/useAgentConsole'
import { ActiveCallPage } from '../pages/ActiveCallPage'
import type { CallSession, DebitCard, Transaction, TransactionCheck } from '../types'
import { transactionAmount, transactionTitle } from '../utilities/transactions'
import { call } from './callFixture'

const cards: DebitCard[] = [
  { id: '1', name: 'Kartu debit', maskedNumber: '5264-****-****-4321', art: 'orange', status: 'ACTIVE' },
  { id: '2', name: 'Kartu kredit', maskedNumber: '5264-****-****-8890', art: 'orange', status: 'ACTIVE' },
  { id: '3', name: 'Kartu debit', maskedNumber: '5264-****-****-1111', art: 'orange', status: 'BLOCKED' },
]
const transactions: Transaction[] = [
  { occurredAt: '2026-12-22T11:42:00Z', amount: 1250000, direction: 'DEBIT', type: 'TRANSFER', counterparty: 'Rina Sari' },
  { occurredAt: '2026-12-21T02:31:00Z', amount: 87500, direction: 'DEBIT', type: 'QRIS', counterparty: null },
  { occurredAt: '2026-12-20T01:05:00Z', amount: 2000000, direction: 'CREDIT', type: 'SALARY', counterparty: null },
]
const verified: CallSession = {
  ...call, verified: true, attempts: [{ ok: false }, { ok: true }],
}

const done = () => vi.fn(async () => true)
let actions: ConsoleActions
let user: ReturnType<typeof userEvent.setup>

function renderPage(session: CallSession) {
  render(<ActiveCallPage audioReady call={session} durationSeconds={100} tickets={[]} actions={actions} notify={vi.fn()} />)
}
const proof = (name: 'Nomor rekening' | 'Nomor kartu') => screen.getByRole('textbox', { name })
const confirmButton = () => screen.getByRole('button', { name: 'Cocok, lanjutkan' })
const blockCaller: CallSession = { ...verified, caller: { ...verified.caller, category: 'BLOCK_CARD' } }
const answerCheck = (result: TransactionCheck | undefined) => vi.mocked(actions.checkTransactions).mockResolvedValueOnce(result)

beforeEach(() => {
  user = userEvent.setup()
  const names = ['toggleMute', 'toggleHold', 'reconnectAudio', 'end', 'verify', 'checkTransactions', 'decideTransactions', 'reloadCards', 'block', 'reportFraud', 'setNotes', 'saveNotes', 'createTicket']
  actions = Object.fromEntries(names.map((name) => [name, done()])) as unknown as ConsoleActions
})
afterEach(cleanup)

it('membuka verifikasi transaksi gagal setelah identitas cocok dan dapat melanjutkannya setelah batal', async () => {
  const caller = { ...call.caller, category: 'FAILED_TRANSACTION' as const }
  renderPage({ ...call, caller })
  expect(screen.getByRole('heading', { name: 'Verifikasi identitas tamu' })).toBeVisible()
  expect(screen.queryByRole('textbox', { name: 'Nomor kartu' })).not.toBeInTheDocument()

  cleanup()
  renderPage({ ...verified, caller })
  expect(screen.getByText('Nasabah melaporkan transaksi gagal')).toBeVisible()
  expect(proof('Nomor kartu')).toBeEnabled()

  await user.click(screen.getByRole('button', { name: 'Batal' }))
  await user.click(screen.getByRole('button', { name: 'Lanjutkan verifikasi transaksi' }))
  expect(proof('Nomor kartu')).toBeEnabled()
})

it.each(['GENERAL', 'LOGIN_ISSUE'] as const)('menawarkan verifikasi sesuai kebutuhan untuk %s', async (category) => {
  renderPage({ ...call, caller: { ...call.caller, category } })
  expect(screen.queryByRole('heading', { name: 'Verifikasi identitas tamu' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Mulai verifikasi identitas' }))
  expect(screen.getByRole('heading', { name: 'Verifikasi identitas tamu' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Verifikasi tambahan' })).not.toBeInTheDocument()
})

it.each(['BLOCK_CARD', 'FRAUD_REPORT'] as const)('menyediakan pencatatan awal dan mengunci aksi protektif untuk %s', (category) => {
  renderPage({ ...call, caller: { ...call.caller, category } })
  expect(screen.getByRole('heading', { name: 'Verifikasi identitas tamu' })).toBeVisible()
  expect(screen.getByText('Terkunci', { exact: true })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Buka Catatan agent' })).toHaveAttribute('href', '#notes-title')
  expect(screen.queryByRole('button', { name: 'Blokir kartu instan' })).not.toBeInTheDocument()
})

it.each([
  ['Blokir kartu instan', 'Nasabah meminta blokir kartu'],
  ['Laporkan fraud', 'Nasabah ingin melaporkan fraud'],
  ['Transaksi gagal', 'Nasabah melaporkan transaksi gagal'],
])('%s untuk tamu membuka verifikasi tambahan lebih dulu', async (action, reason) => {
  renderPage(verified)
  expect(screen.getByText(`percobaan 2 dari ${MAX_VERIFY_ATTEMPTS}`, { exact: false })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Verifikasi tambahan' })).not.toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Kartu nasabah' })).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: action }))
  expect(screen.getByText(reason)).toBeVisible()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Batal' }))
  expect(screen.queryByRole('heading', { name: 'Verifikasi tambahan' })).not.toBeInTheDocument()
  expect(actions.decideTransactions).not.toHaveBeenCalled()
})

it('mengirim hanya nomor rekening atau 4 digit kartu, dan menampilkan sisa kesempatan saat tidak cocok', async () => {
  renderPage(blockCaller)
  answerCheck({ match: false, attemptsLeft: 1, transactions: null })
  await user.type(proof('Nomor rekening'), '1234-567 890{Enter}')
  expect(actions.checkTransactions).toHaveBeenLastCalledWith({ accountNumber: '1234567890' })
  expect(await screen.findByText('Nomor rekening tidak cocok dengan data nasabah. Sisa 1 kesempatan.')).toBeVisible()

  await user.type(proof('Nomor kartu'), '432')
  expect(screen.getByRole('button', { name: 'Cocokkan nomor kartu' })).toBeDisabled()
  answerCheck({ match: true, attemptsLeft: 1, transactions })
  await user.type(proof('Nomor kartu'), '1{Enter}')
  expect(actions.checkTransactions).toHaveBeenLastCalledWith({ cardLast4: '4321' })
  expect(await screen.findByText('Transfer ke Rina Sari')).toBeVisible()
  expect(screen.getByText('−Rp1.250.000')).toBeVisible()
  expect(screen.getByText('+Rp2.000.000')).toBeVisible()
})

it('konfirmasi baru terbuka setelah dua transaksi dicentang', async () => {
  renderPage(blockCaller)
  answerCheck({ match: true, attemptsLeft: 2, transactions })
  await user.type(proof('Nomor kartu'), '4321{Enter}')
  const boxes = await screen.findAllByRole('checkbox')
  await user.click(boxes[0])
  expect(confirmButton()).toBeDisabled()
  await user.click(boxes[1])
  await user.click(confirmButton())
  expect(actions.decideTransactions).toHaveBeenCalledExactlyOnceWith(true)
})

it('daftar kosong tetap bisa dikonfirmasi, dan menolak meminta pencocokan nomor lagi', async () => {
  renderPage(blockCaller)
  answerCheck({ match: true, attemptsLeft: 2, transactions: [] })
  await user.type(proof('Nomor kartu'), '4321{Enter}')
  expect(await screen.findByText(/Tidak ada transaksi dalam 90 hari terakhir/)).toBeVisible()
  expect(confirmButton()).toBeEnabled()

  vi.mocked(actions.decideTransactions).mockResolvedValueOnce({ transactionCheckPassed: false, attemptsLeft: 1 })
  await user.click(screen.getByRole('button', { name: 'Tidak cocok' }))
  expect(actions.decideTransactions).toHaveBeenCalledExactlyOnceWith(false)
  expect(await screen.findByRole('alert')).toHaveTextContent('Transaksi ditandai tidak cocok')
  expect(proof('Nomor rekening')).toBeVisible()
})

it('permintaan yang gagal tidak dianggap tidak cocok dan tidak menghapus daftar transaksi', async () => {
  renderPage(blockCaller)
  answerCheck(undefined)
  await user.type(proof('Nomor kartu'), '4321{Enter}')
  expect(screen.queryByText(/tidak cocok dengan data nasabah/)).not.toBeInTheDocument()
  answerCheck({ match: true, attemptsLeft: 2, transactions })
  await user.click(screen.getByRole('button', { name: 'Cocokkan nomor kartu' }))
  await screen.findByText('Transfer ke Rina Sari')
  vi.mocked(actions.decideTransactions).mockResolvedValueOnce(undefined)
  await user.click(screen.getByRole('button', { name: 'Tidak cocok' }))
  expect(screen.getByText('Transfer ke Rina Sari')).toBeVisible()
})

it('setelah cek transaksi lolos, kartu tamu tampil dan bisa diblokir', async () => {
  renderPage({ ...blockCaller, transactionCheckPassed: true, cards, cardsLoadStatus: 'ready' })
  expect(screen.queryByRole('heading', { name: 'Verifikasi tambahan' })).not.toBeInTheDocument()
  expect(screen.queryByText('+ Verifikasi')).not.toBeInTheDocument()
  await user.click(screen.getAllByRole('button', { name: 'Blokir kartu' })[1])
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Blokir sekarang' }))
  expect(actions.block).toHaveBeenCalledExactlyOnceWith('2', 'LOST')
})

it('laporan fraud langsung terbuka setelah transaksi cocok', async () => {
  renderPage({ ...verified, caller: { ...verified.caller, category: 'FRAUD_REPORT' } })
  answerCheck({ match: true, attemptsLeft: 2, transactions: [] })
  await user.type(proof('Nomor kartu'), '4321{Enter}')
  vi.mocked(actions.decideTransactions).mockResolvedValueOnce({ transactionCheckPassed: true, attemptsLeft: 2 })
  await user.click(await screen.findByRole('button', { name: 'Cocok, lanjutkan' }))
  expect(await screen.findByRole('dialog')).toHaveTextContent(/fraud/i)
})

it('Transaksi gagal membuka tiket Transaksi bermasalah setelah transaksi cocok', async () => {
  renderPage(verified)
  expect(screen.getAllByText('+ Verifikasi')).toHaveLength(3)
  await user.click(screen.getByRole('button', { name: 'Transaksi gagal' }))
  answerCheck({ match: true, attemptsLeft: 2, transactions: [] })
  await user.type(proof('Nomor kartu'), '4321{Enter}')
  vi.mocked(actions.decideTransactions).mockResolvedValueOnce({ transactionCheckPassed: true, attemptsLeft: 2 })
  await user.click(await screen.findByRole('button', { name: 'Cocok, lanjutkan' }))
  expect(within(await screen.findByRole('dialog')).getByRole('radio', { name: 'Transaksi bermasalah' })).toBeChecked()

  cleanup()
  renderPage({ ...verified, transactionCheckPassed: true, cards, cardsLoadStatus: 'ready' })
  await user.click(screen.getByRole('button', { name: 'Transaksi gagal' }))
  expect(within(screen.getByRole('dialog')).getByRole('radio', { name: 'Transaksi bermasalah' })).toBeChecked()
})

it('menamai transaksi, termasuk jenis yang belum dikenal', () => {
  const of = (patch: Partial<Transaction>) => transactionTitle({ ...transactions[0], ...patch })
  expect(of({ direction: 'CREDIT' })).toBe('Transfer dari Rina Sari')
  expect(of({ counterparty: null })).toBe('Transfer keluar')
  expect(of({ type: 'QRIS', counterparty: 'Kopi Senja' })).toBe('Pembayaran QRIS · Kopi Senja')
  expect(of({ type: 'TOP_UP', counterparty: null })).toBe('TOP_UP')
  expect(transactionAmount({ ...transactions[0], amount: 87500 })).toBe('−Rp87.500')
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
