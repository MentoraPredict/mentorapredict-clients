import { defineConfig } from '@playwright/test'

// Opens the compiled application in Electron: no browser to download and no server to start.
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  outputDir: './e2e-results',
  forbidOnly: !!process.env.CI,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
})
