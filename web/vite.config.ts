/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig(({ mode }) => {
  // Not a VITE_ variable: only the development server reads it.
  const identity = loadEnv(mode, fromHere('..'), 'IDENTITY_').IDENTITY_PROXY_TARGET || 'http://localhost:8081'
  // identity-service does not allow other origins (CORS), so in development Vite forwards /api.
  const proxy = { '/api': { target: identity, rewrite: (path: string) => path.replace(/^\/api/, '') } }

  return {
    plugins: [react(), tailwindcss()],
    // The .env files live at the repository root, next to .env.example.
    envDir: fromHere('..'),
    resolve: {
      alias: {
        '@': fromHere('./src'),
        '@features': fromHere('./features'),
      },
    },
    // The Keycloak client mentora-web only accepts redirects to this port.
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 5173, strictPort: true, proxy },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['{src,features}/**/*.test.{ts,tsx}'],
      restoreMocks: true,
      // Turborepo runs lint, typecheck, build and test at the same time. One thread starts faster
      // than several processes on a busy machine, where the worker can time out.
      pool: 'threads',
      // Filling a whole form can take more than the default 5 seconds on that machine.
      testTimeout: 20_000,
      maxWorkers: 1,
    },
  }
})
