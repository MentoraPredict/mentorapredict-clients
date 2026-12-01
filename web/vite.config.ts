/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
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
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['{src,features}/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    // Turborepo runs lint, typecheck, build and test at the same time. One thread starts faster
    // than several processes on a busy machine, where the worker can time out.
    pool: 'threads',
    maxWorkers: 1,
  },
})
