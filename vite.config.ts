import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Where the dev and preview servers forward /api and /ws (wondr Care backend,
  // docs: https://wondr-api.azzban.my.id/docs/). Override with BACKEND_URL, see .env.example.
  const backend = loadEnv(mode, process.cwd(), '').BACKEND_URL || 'https://wondr-api.azzban.my.id'
  const proxy = {
    '/api': { target: backend, changeOrigin: true },
    '/ws': { target: backend, changeOrigin: true, ws: true },
  }

  return {
    server: { proxy },
    preview: { proxy },
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react(), tailwindcss(), babel({ presets: [reactCompilerPreset()] })],
  }
})
