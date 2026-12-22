import { act, within } from '@testing-library/react/pure'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as ReactDOMClient from 'react-dom/client'
import { saveWorkspaceSession } from '../utilities/auth/workspaceSession'

vi.mock('react-dom/client', { spy: true })

const modules = import.meta.glob('../**/*.{ts,tsx}', {
  eager: false,
})
const sourceFiles = Object.entries(modules).filter(([path]) =>
  !path.startsWith('../test/') &&
  !/\.(?:test|spec)\.[^.]+$/.test(path) &&
  !path.endsWith('.d.ts') &&
  path !== '../main.tsx',
)

it.each(sourceFiles)('dapat memuat modul %s', async (_path, load) => {
  await expect(load()).resolves.toBeTypeOf('object')
})

describe('startup aplikasi', () => {
  let root: HTMLDivElement
  let appRoot: ReactDOMClient.Root | undefined

  beforeEach(async () => {
    localStorage.clear()
    sessionStorage.clear()
    appRoot = undefined
    root = document.createElement('div')
    root.id = 'root'
    document.body.append(root)
    const original = await vi.importActual<typeof ReactDOMClient>('react-dom/client')
    vi.mocked(ReactDOMClient.createRoot).mockImplementation((container, options) => {
      appRoot = original.createRoot(container, options)
      return appRoot
    })
  })

  afterEach(async () => {
    if (appRoot) await act(async () => appRoot?.unmount())
    root.remove()
    vi.mocked(ReactDOMClient.createRoot).mockReset()
    saveWorkspaceSession(null)
    localStorage.clear()
    sessionStorage.clear()
  })

  it('menjalankan src/main.tsx dan menampilkan login pada root aplikasi', async () => {
    await import('../main')
    const signIn = await within(root).findByRole('button', { name: 'Masuk' })
    expect(signIn).toBeVisible()
  })
})

const images = import.meta.glob('../**/*.svg', { query: '?raw', import: 'default' })

it.each(Object.entries(images))('memuat aset SVG yang valid %s', async (_path, load) => {
  const content = await load() as string
  const xml = new DOMParser().parseFromString(content, 'image/svg+xml')
  expect(xml.querySelector('parsererror')).toBeNull()
  expect(xml.documentElement.localName).toBe('svg')
})
