import playwright from 'eslint-plugin-playwright'

const recommended = playwright.configs['flat/recommended']

/** Rules for the end to end tests of an application. Among others, they reject fixed waits. */
export default [
  {
    ...recommended,
    files: ['e2e/**/*.ts'],
    rules: {
      ...recommended.rules,
      'playwright/expect-expect': ['error', { assertFunctionNames: ['expectAccessible', 'expectNoSideScroll'] }],
      // A test may be skipped when it cannot run against a deployed environment.
      'playwright/no-skipped-test': ['error', { allowConditional: true }],
    },
  },
]
