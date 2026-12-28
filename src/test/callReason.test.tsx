import { render, screen, type RenderResult } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { ReactElement } from 'react'
import { IncomingCallModal } from '../components/organisms/call'
import { RecentCallsCard } from '../components/organisms/home'
import { toCallRecord } from '../api/mappers'
import type { CallCategory } from '../types'
import { call } from './callFixture'

let views: RenderResult[]

beforeEach(() => { views = [] })
afterEach(() => { views.forEach((view) => view.unmount()) })

function renderView(element: ReactElement) {
  views.push(render(element))
}

const record = (callReason: string) => toCallRecord({
  uuid: `call-${callReason}`, callerType: 'GUEST', guestName: 'Tamu Uji', guestPhone: null, status: 'ENDED',
  verificationStatus: 'UNVERIFIED', queuedAt: '2026-12-27T09:00:00.000Z', answeredAt: null, durationSec: 60,
  callReason: callReason as CallCategory,
})

it('menampilkan alasan transaksi gagal di riwayat dan panggilan masuk', () => {
  renderView(<RecentCallsCard onOpenCall={() => {}} calls={[record('FAILED_TRANSACTION')]} onOpenHistory={() => {}} />)
  expect(screen.getByText('Transaksi gagal')).toBeVisible()
  renderView(<IncomingCallModal caller={{ ...call.caller, category: 'FAILED_TRANSACTION' }} secondsLeft={20} waitSeconds={0} onAnswer={() => {}} onReject={() => {}} />)
  expect(screen.getAllByText('Transaksi gagal')).toHaveLength(3)
})

it('tetap tampil saat backend mengirim alasan yang belum dikenal', () => {
  renderView(<RecentCallsCard onOpenCall={() => {}} calls={[record('ALASAN_BARU')]} onOpenHistory={() => {}} />)
  expect(screen.getByText('Alasan baru')).toBeVisible()
})
