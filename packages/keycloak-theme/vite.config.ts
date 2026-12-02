/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { keycloakify } from 'keycloakify/vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    // The tests do not need it. When it loads, it replaces the resources of Keycloak in public/: the
    // build does the same, and both fail (ENOTEMPTY) when Turborepo runs them at the same time.
    mode !== 'test' &&
      keycloakify({
        themeName: 'mentora',
        // Only the login pages are themed. The account console keeps the one of Keycloak.
        accountThemeImplementation: 'none',
      }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    pool: 'threads' as const,
    maxWorkers: 1,
    // Longer than the wait for a page to appear (see src/test/setup.ts).
    testTimeout: 30_000,
  },
}))
