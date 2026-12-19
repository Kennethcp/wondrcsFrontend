import { render, screen } from '@testing-library/react/pure'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { call } from '../../../test/callFixture'
import { ConsentCard } from './ConsentCard'

let view: Pick<ReturnType<typeof render>, 'unmount' | 'rerender'>
let testContainer: HTMLDivElement

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = render(<ConsentCard call={call} />, { container: testContainer })
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  expect(document.body).toBeEmptyDOMElement()
})

it('menampilkan keputusan nasabah ketika persetujuan rekaman berubah', () => {
  expect(screen.getByText('Menunggu jawaban')).toBeVisible()

  view.rerender(<ConsentCard call={{ ...call, consent: 'declined' }} />)
  expect(screen.getByText('Ditolak')).toBeVisible()
  expect(screen.getByText(/panggilan tetap berjalan tanpa rekaman/i)).toBeVisible()
  expect(screen.queryByText('Menunggu jawaban')).not.toBeInTheDocument()

  view.rerender(<ConsentCard call={{ ...call, consent: 'agreed', consentAt: 1000 }} />)
  expect(screen.getByText('Disetujui')).toBeVisible()
  expect(screen.getByText(/persetujuan diterima pada/i)).toBeVisible()
})
