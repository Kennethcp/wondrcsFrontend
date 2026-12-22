import { render, screen } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GuestVerificationCard } from '../components/organisms/call/GuestVerificationCard'
import type { GuestAnswers } from '../types'
import { call } from './callFixture'

let onVerify: ReturnType<typeof vi.fn<(answers: GuestAnswers) => void>>
let user: ReturnType<typeof userEvent.setup>

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  onVerify = vi.fn()
  user = userEvent.setup()
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  onVerify.mockReset()
})

it('tidak mengirim permintaan verifikasi jika jawaban kosong', async () => {
  view = render(<GuestVerificationCard call={call} onVerify={onVerify} />, { container: testContainer })
  expect(screen.getByRole('button', { name: 'Verifikasi' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Verifikasi' }))
  expect(screen.getByText('Isi ketiga jawaban sebelum dicocokkan.')).toBeVisible()
  expect(onVerify).not.toHaveBeenCalled()
})

it('mengunci verifikasi setelah tiga kegagalan', async () => {
  const attempts = Array.from({ length: 3 }, () => ({ ok: false }))
  view = render(<GuestVerificationCard call={{ ...call, attempts }} onVerify={onVerify} />, { container: testContainer })
  const submit = screen.getByRole('button', { name: 'Verifikasi' })
  expect(screen.getByText('Verifikasi terkunci')).toBeVisible()
  expect(screen.getByRole('textbox', { name: 'Nomor HP terdaftar' })).toBeDisabled()
  expect(submit).toBeDisabled()
  await user.click(submit)
  expect(onVerify).not.toHaveBeenCalled()
})

it.each([
  ['31021990', false],
  ['28021990', true],
] as const)('A5/AC-07: memvalidasi tanggal lahir %s sebelum mengirim jawaban', async (birthDate, valid) => {
  view = render(<GuestVerificationCard call={call} onVerify={onVerify} />, { container: testContainer })

  await user.type(screen.getByRole('textbox', { name: 'Nomor HP terdaftar' }), '081200000001')
  await user.type(screen.getByRole('textbox', { name: 'Tanggal lahir' }), birthDate)
  await user.type(screen.getByRole('textbox', { name: 'Nama ibu kandung' }), 'Ibu Uji')
  await user.click(screen.getByRole('button', { name: 'Verifikasi' }))

  if (valid) {
    expect(onVerify).toHaveBeenCalledExactlyOnceWith({
      phone: '081200000001',
      birthDate: '28/02/1990',
      motherName: 'Ibu Uji',
    })
  } else {
    expect(screen.getByRole('textbox', { name: 'Tanggal lahir' })).toHaveAttribute('aria-invalid', 'true')
    expect(onVerify).not.toHaveBeenCalled()
  }
})
