import { defineConfig, devices } from '@playwright/test'

interface ApplicationUnderTest {
  /** Port where the compiled application is served for the tests. */
  port: number
  /** Compiles the application and serves it. */
  command: string
  /** Public settings of the build used by the tests. */
  env?: Record<string, string>
}

export function defineE2EConfig({ port, command, env = {} }: ApplicationUnderTest) {
  // With E2E_BASE_URL the same tests run against a deployed environment, and nothing is compiled.
  const deployed = process.env.E2E_BASE_URL
  const url = deployed || `http://localhost:${port}`
  // For example "msedge", to use an installed browser instead of the one of Playwright.
  const channel = process.env.E2E_CHANNEL || undefined

  return defineConfig({
    testDir: './e2e',
    // Not ".test" or ".spec": Vitest must not pick them up.
    testMatch: '**/*.e2e.ts',
    outputDir: './e2e-results',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    // One retry shows which tests are flaky: they are reported, not hidden (DOC-CAL-03, section 14).
    retries: process.env.CI ? 1 : 0,
    // Two browsers at a time are enough and fit a small computer.
    workers: 2,
    timeout: 60_000,
    expect: { timeout: 15_000 },
    reporter: process.env.CI
      ? [['list'], ['github'], ['html', { open: 'never', outputFolder: './e2e-report' }]]
      : 'list',
    use: { baseURL: url, locale: 'es-EC', trace: 'retain-on-failure' },
    projects: [
      { name: 'escritorio', use: { ...devices['Desktop Chrome'], channel } },
      { name: 'movil', use: { ...devices['Pixel 7'], channel } },
    ],
    webServer: deployed
      ? undefined
      : { command, url, env: { ...(process.env as Record<string, string>), ...env }, timeout: 240_000 },
  })
}
