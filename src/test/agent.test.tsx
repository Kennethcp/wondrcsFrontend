import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { GuestVerificationCard } from '../components/organisms/call/GuestVerificationCard'
import { call } from './callFixture'

it('tidak mengirim permintaan verifikasi jika jawaban kosong', async () => {
  const onVerify = vi.fn()
  render(<GuestVerificationCard call={call} onVerify={onVerify} />)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Verifikasi' }))
  expect(screen.getByText('Isi ketiga jawaban sebelum dicocokkan.')).toBeVisible()
  expect(onVerify).not.toHaveBeenCalled()
})

it('mengunci verifikasi setelah tiga kegagalan', async () => {
  const onVerify = vi.fn()
  const attempts = Array.from({ length: 3 }, () => ({ ok: false }))
  render(<GuestVerificationCard call={{ ...call, attempts }} onVerify={onVerify} />)
  const submit = screen.getByRole('button', { name: 'Verifikasi' })
  expect(screen.getByText('Verifikasi terkunci')).toBeVisible()
  expect(screen.getByRole('textbox', { name: 'Nomor HP terdaftar' })).toBeDisabled()
  expect(submit).toBeDisabled()
  await userEvent.setup().click(submit)
  expect(onVerify).not.toHaveBeenCalled()
})

it.each([
  ['31021990', false],
  ['28021990', true],
] as const)('A5/AC-07: memvalidasi tanggal lahir %s sebelum mengirim jawaban', async (birthDate, valid) => {
  const onVerify = vi.fn()
  const user = userEvent.setup()
  render(<GuestVerificationCard call={call} onVerify={onVerify} />)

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
