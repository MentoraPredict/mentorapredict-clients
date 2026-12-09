# Testing the clients

The strategy is DOC-CAL-03 and the tools are chosen in DOC-ARQ-13. This page says what exists in
this repository and where each new test goes.

## Levels

| Level | Where | Tool | Runs | State |
| --- | --- | --- | --- | --- |
| Static | Every package | ESLint, TypeScript | Each pull request | In place |
| Unit | `packages/core`, `web`, `packages/keycloak-theme`, `mobile`, `desktop` | Vitest; Jest in `mobile` | Each pull request | In place |
| Component (screens with a simulated API) | `web`, `mobile`, `packages/keycloak-theme` | Testing Library | Each pull request | In place |
| Functional and end to end, with accessibility | `web/e2e` | Playwright and axe | Before a release | Started |
| Smoke after a deployment | The tests tagged `@smoke` | Playwright with `E2E_BASE_URL` | Each deployment | Ready; nothing is deployed yet |
| Contract with the services | | Pact (DOC-CAL-03, section 3.1) | Each pull request | Pending |
| Integration with real services | | Playwright on a shared environment | After a merge, every night | Pending: needs that environment |
| End to end on a phone | `mobile` | Maestro | Every night, before a release | Pending: needs the real sign-in (MPC-620) and an emulator |
| End to end on the desktop | `desktop/e2e` | Playwright for Electron, with a simulated identity-service | Before building the installer; `pnpm --filter @mentorapredict/desktop run e2e:app` | In place: sign-in and session |

## Coverage

`pnpm test` fails in [`packages/core`](../packages/core) when less than 80 % of its lines,
statements, functions or branches run
([`vitest.config.ts`](../packages/core/vitest.config.ts)). Both applications depend on that code.
The other packages do not measure coverage yet.

## Commands

```bash
pnpm test                                       # unit and component tests
pnpm --filter @mentorapredict/e2e exec playwright install chromium   # once, for the next ones
pnpm e2e                                        # end to end tests of every application
pnpm --filter @mentorapredict/web e2e           # only the web
```

To use the installed Edge instead of downloading a browser, set `E2E_CHANNEL=msedge`.

To check a deployed environment, without compiling anything:

```bash
E2E_BASE_URL=https://example.test pnpm --filter @mentorapredict/web exec playwright test --grep @smoke
```

## End to end tests

Each application compiles itself into `dist-e2e/` and the tests run on that build, on a desktop and
on a phone screen. [`packages/e2e`](../packages/e2e) holds what they share:

- `defineE2EConfig`: server, browsers, one retry in CI to detect flaky tests.
- `test`: fails when the page logs an error.
- `expectAccessible` (automatic rules of WCAG 2.2 AA) and `expectNoSideScroll`.
- ESLint rules for Playwright, which reject fixed waits among other things.

The web tests simulate the sign-in and the API ([`identity.ts`](../web/e2e/support/identity.ts)):
they check the application, not Keycloak or the services. Never write real data in them.

Keep end to end tests for the critical paths. Rules and messages belong to unit and component tests.

## Add end to end tests to another application

1. In its `package.json`, add the script `"e2e": "playwright test"` and the development dependencies
   `@mentorapredict/e2e` and `@playwright/test`.
2. Add `playwright.config.ts` with `defineE2EConfig` and a free port.
3. Write the tests in `e2e/*.e2e.ts`.
4. Add `...e2e` from `@mentorapredict/e2e/eslint` to its ESLint configuration, and the folder to its
   type check.

CI includes it without further changes.
