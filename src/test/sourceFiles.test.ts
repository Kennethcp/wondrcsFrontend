import { within } from '@testing-library/react'
import { expect, it } from 'vitest'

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

it('menjalankan src/main.tsx dan menampilkan login pada root aplikasi', async () => {
  const root = document.createElement('div')
  root.id = 'root'
  document.body.append(root)

  try {
    await import('../main')
    const signIn = await within(root).findByRole('button', { name: 'Masuk' })
    expect(signIn).toBeVisible()
  } finally {
    root.remove()
  }
})

const images = import.meta.glob('../**/*.svg', { query: '?raw', import: 'default' })

it.each(Object.entries(images))('memuat aset SVG yang valid %s', async (_path, load) => {
  const content = await load() as string
  const xml = new DOMParser().parseFromString(content, 'image/svg+xml')
  expect(xml.querySelector('parsererror')).toBeNull()
  expect(xml.documentElement.localName).toBe('svg')
})
