import type { Page } from '@playwright/test'
import { createHash } from 'node:crypto'

/*
 * A simulated identity-service: the browser asks for it and the test answers. Nothing leaves the
 * machine, and every person and identifier is invented. It checks the application, not the service.
 */

const METHOD = 'c1111111-1111-4111-8111-111111111111'

const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString('base64url')

function session(roles: string[]) {
  const claims = {
    sub: 'aaaaaaaa-0000-4000-8000-000000000001',
    tid: 'bbbbbbbb-0000-4000-8000-000000000002',
    roles,
    idp: 'keycloak',
  }
  return {
    accessToken: `${encode({ alg: 'RS256' })}.${encode(claims)}.unsigned`,
    tokenType: 'Bearer',
    expiresAt: '2099-01-01T00:00:00Z',
    refreshExpiresAt: '2099-01-02T00:00:00Z',
  }
}

/**
 * The sign-in screen asks identity-service for its methods, and the tests have no service to answer.
 * A deployed environment (E2E_BASE_URL) answers by itself.
 */
export async function simulateLoginMethods(page: Page) {
  if (process.env.E2E_BASE_URL) return
  await page.route('**/api/v1/login-methods', (route) =>
    route.fulfill({ json: { methods: [{ id: METHOD, kind: 'KEYCLOAK', name: 'Cuentas propias' }] } }),
  )
}

/** `denied` is the answer for somebody without an account in the institution. */
export async function simulateIdentity(page: Page, roles: string[], { denied = false } = {}) {
  await simulateLoginMethods(page)
  let challenge = ''
  // The page of the provider and the way back, as one step.
  await page.route(/\/api\/v1\/redirect-sign-ins\?/, (route) => {
    const query = new URL(route.request().url()).searchParams
    challenge = query.get('codeChallenge') ?? ''
    const back = new URL(query.get('returnUri') ?? '')
    back.search = denied ? 'error=access_denied' : 'code=e2e-code'
    return route.fulfill({
      contentType: 'text/html',
      // The empty icon keeps the browser from asking for one that does not exist.
      body: `<!doctype html><link rel="icon" href="data:,"><script>location.replace(${JSON.stringify(back.href)})</script>`,
    })
  })
  await page.route('**/api/v1/redirect-sign-ins/sessions', (route) => {
    const { codeVerifier } = route.request().postDataJSON() as { codeVerifier: string }
    const matches = createHash('sha256').update(codeVerifier).digest('base64url') === challenge
    return matches ? route.fulfill({ json: session(roles) }) : route.fulfill({ status: 401 })
  })
  await page.route('**/api/v1/sessions/renewal', (route) => route.fulfill({ json: session(roles) }))
  await page.route('**/api/v1/sessions/closure', (route) => route.fulfill({ status: 204 }))
  // Every session asks tenant-service which modules are on.
  await page.route('**/api/v1/modules', (route) => route.fulfill({ json: { institutionName: null, activeModules: [] } }))
}

/** Opens the application and signs in as a person with those roles. */
export async function signIn(page: Page, roles: string[]) {
  await simulateIdentity(page, roles)
  await page.goto('/login')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await page.getByRole('banner').waitFor()
}

/**
 * Opens an option of the application that is on screen. The side bar on a wide screen, the bottom one on a phone,
 * where the options that do not fit in the bar are under "Más".
 */
export async function openOption(page: Page, path: string) {
  const more = page.getByRole('button', { name: 'Más', exact: true })
  if (await more.isVisible()) await more.click()
  await page.locator(`a[href="${path}"]`).filter({ visible: true }).click()
}
