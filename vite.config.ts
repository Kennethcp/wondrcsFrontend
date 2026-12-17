import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'https://app-cs-mock.azzban.my.id'
  return {
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      coverage: {
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/test/**', 'src/**/*.{test,spec}.{ts,tsx}', 'src/**/*.d.ts'],
        reporter: ['text-summary', 'html', 'json-summary'],
      },
    },
    server: {
      // Transform the app as soon as the dev server starts, before the browser asks for it:
      // the React Compiler (Babel) pass is the slow part of the first page load.
      warmup: { clientFiles: ['./src/main.tsx', './src/pages/**/*.tsx'] },
      proxy: {
        '/api': { target, changeOrigin: true },
        '/ws/signaling': { target, changeOrigin: true, ws: true },
        '/health': { target, changeOrigin: true },
      },
    },
    devtools: mode === 'test' ? false : { apply: 'serve' },
    plugins: [
      react(),
      tailwindcss(),
      babel({ presets: [reactCompilerPreset()] })
    ],
  }
})
