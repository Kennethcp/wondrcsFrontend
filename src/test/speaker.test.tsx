import { render, screen, waitFor } from '@testing-library/react/pure'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AudioReadinessCard } from '../components/organisms/home/AudioReadinessCard'
import { playHoldMusicOnce } from '../hooks/useAudioDevices'

vi.mock('../hooks/useAudioDevices', { spy: true })

let testContainer: HTMLDivElement
let view: Pick<ReturnType<typeof render>, 'unmount'> | undefined

beforeEach(() => {
  testContainer = document.body.appendChild(document.createElement('div'))
  view = undefined
  vi.mocked(playHoldMusicOnce).mockReset()
  vi.mocked(playHoldMusicOnce).mockImplementationOnce((onLevel) => {
    let finish!: () => void
    const done = new Promise<void>((resolve) => {
      finish = resolve
    })
    onLevel(45)
    return {
      done,
      stop: () => {
        onLevel(0)
        finish()
      },
    }
  })
})

afterEach(() => {
  view?.unmount()
  testContainer.remove()
  vi.mocked(playHoldMusicOnce).mockReset()
})

it('menampilkan level speaker saat memutar tes dan mengosongkannya setelah berhenti', async () => {
  const user = userEvent.setup()
  view = render(<AudioReadinessCard />, { container: testContainer })
  const meter = screen.getByRole('meter', { name: 'Level suara speaker' })
  expect(meter).toHaveAttribute('aria-valuenow', '0')

  await user.click(screen.getByRole('button', { name: 'Tes speaker' }))
  expect(meter).toHaveAttribute('aria-valuenow', '45')
  expect(meter).toHaveAttribute('aria-valuetext', 'Memutar')


  await user.click(screen.getByRole('button', { name: 'Berhenti' }))
  await waitFor(() => expect(meter).toHaveAttribute('aria-valuenow', '0'))
  expect(screen.getByRole('button', { name: 'Tes speaker' })).toBeVisible()
})
