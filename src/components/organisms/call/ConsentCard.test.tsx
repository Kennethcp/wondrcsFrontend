import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { call } from '../../../test/callFixture'
import { ConsentCard } from './ConsentCard'

it('menampilkan keputusan nasabah ketika persetujuan rekaman berubah', () => {
  const { rerender } = render(<ConsentCard call={call} />)
  expect(screen.getByText('Menunggu jawaban')).toBeVisible()

  rerender(<ConsentCard call={{ ...call, consent: 'declined' }} />)
  expect(screen.getByText('Ditolak')).toBeVisible()
  expect(screen.getByText(/panggilan tetap berjalan tanpa rekaman/i)).toBeVisible()
  expect(screen.queryByText('Menunggu jawaban')).not.toBeInTheDocument()

  rerender(<ConsentCard call={{ ...call, consent: 'agreed', consentAt: 1000 }} />)
  expect(screen.getByText('Disetujui')).toBeVisible()
  expect(screen.getByText(/persetujuan diterima pada/i)).toBeVisible()
})
