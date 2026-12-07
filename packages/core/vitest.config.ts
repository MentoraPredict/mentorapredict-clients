import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      // Every source file counts, also the ones no test imports.
      include: ['src/**/*.ts'],
      // Only types: there is nothing to execute.
      exclude: ['src/**/*.test.ts', 'src/identity/contract.ts', 'src/tenant/contract.ts'],
      reporter: ['text'],
      // The same minimum that mentorapredict-services asks of its domain code.
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
})
