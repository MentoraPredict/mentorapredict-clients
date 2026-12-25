/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const fromHere = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig(({ mode }) => {
  // Not VITE_ variables: only the development server reads them.
  const identity = loadEnv(mode, fromHere('..'), 'IDENTITY_').IDENTITY_PROXY_TARGET || 'http://localhost:8081'
  const classrooms =
    loadEnv(mode, fromHere('..'), 'CLASSROOM_').CLASSROOM_PROXY_TARGET || 'http://localhost:8090'
  const tenant = loadEnv(mode, fromHere('..'), 'TENANT_').TENANT_PROXY_TARGET || 'http://localhost:8083'
  const audit = loadEnv(mode, fromHere('..'), 'AUDIT_').AUDIT_PROXY_TARGET || 'http://localhost:8101'
  // integration-service does not exist yet: the port is a proposal.
  const integrations = loadEnv(mode, fromHere('..'), 'INTEGRATION_').INTEGRATION_PROXY_TARGET || 'http://localhost:8102'
  const toIntegrations = { target: integrations, rewrite: (path: string) => path.replace(/^\/api/, '') }
  const toAudit = { target: audit, rewrite: (path: string) => path.replace(/^\/api/, '') }
  const toTenant = { target: tenant, rewrite: (path: string) => path.replace(/^\/api/, '') }
  // The services do not allow other origins (CORS), so in development Vite forwards /api.
  // Classroom routes go first: the general /api rule must not swallow them.
  const proxy = {
    '/api/v1/aulas': {
      target: classrooms,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
    '/api/v1/paralelos': {
      target: classrooms,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
    '/api/v1/pases-de-lista': {
      target: classrooms,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
    '/api/v1/asistencias': {
      target: classrooms,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
    '/api/v1/modules': toTenant,
    '/api/v1/module-settings': toTenant,
    '/api/v1/institution': toTenant,
    '/api/v1/parameters': toTenant,
    '/api/v1/audit-records': toAudit,
    '/api/v1/integrity-checkpoints': toAudit,
    '/api/v1/integrity-verifications': toAudit,
    '/api/v1/anomaly-alerts': toAudit,
    '/api/v1/integrations': toIntegrations,
    '/api/v1/integration-deliveries': toIntegrations,
    '/api': { target: identity, rewrite: (path: string) => path.replace(/^\/api/, '') },
  }

  return {
    // A published build may live below the root of a site, as in QA behind API Gateway.
    base: process.env.WEB_BASE_PATH || '/',
    plugins: [
      react(),
      tailwindcss(),
      // The manifest lives in public/ so its relative addresses work at any base path.
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        manifest: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
        },
        devOptions: { enabled: false },
      }),
    ],
    // The .env files live at the repository root, next to .env.example.
    envDir: fromHere('..'),
    resolve: {
      alias: {
        '@': fromHere('./src'),
        '@features': fromHere('./features'),
      },
    },
    // identity-service only returns to this port after Keycloak (IDN_SIGN_IN_RETURN_URLS).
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
