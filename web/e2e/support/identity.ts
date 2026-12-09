import type { Page, Route } from '@playwright/test'

/*
 * A simulated identity provider: the browser asks for it and the test answers. Nothing leaves the
 * machine, and every person and identifier is invented. It checks the application, not Keycloak.
 */

export const ISSUER = 'http://idp.e2e.test/realms/mentora'

const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString('base64url')

function token(roles: string[]) {
  const now = Math.floor(Date.now() / 1000)
  const claims = {
    iss: ISSUER,
    aud: 'mentora-web',
    sub: 'aaaaaaaa-0000-4000-8000-000000000001',
    tid: 'bbbbbbbb-0000-4000-8000-000000000002',
    roles,
    idp: 'propio',
    iat: now,
    exp: now + 3600,
  }
  return `${encode({ alg: 'RS256' })}.${encode(claims)}.unsigned`
}

const json = (route: Route, body: object) =>
  route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } })

/**
 * The sign-in screen asks identity-service for its methods, and the tests have no service to answer.
 * A deployed environment (E2E_BASE_URL) answers by itself.
 */
export async function simulateLoginMethods(page: Page) {
  if (process.env.E2E_BASE_URL) return
  await page.route('**/api/v1/login-methods', (route) =>
    route.fulfill({
      json: { methods: [{ id: 'c1111111-1111-4111-8111-111111111111', kind: 'KEYCLOAK', name: 'Cuentas propias' }] },
    }),
  )
}

/**
 * Once signed in, the application asks tenant-service which modules the institution has. The tests have
 * no such service (the dev server's proxy answers 502, which the browser reports as an error), so an
 * installation without modules answers. A deployed environment (E2E_BASE_URL) answers by itself.
 */
export async function simulateInstallation(page: Page) {
  if (process.env.E2E_BASE_URL) return
  await page.route('**/api/v1/modules', (route) =>
    route.fulfill({ json: { institutionName: 'Unidad Educativa de Prueba', activeModules: [] } }),
  )
}

export async function simulateIdentity(page: Page, roles: string[]) {
  await simulateLoginMethods(page)
  await simulateInstallation(page)
  await page.route(`${ISSUER}/**`, async (route) => {
    const url = new URL(route.request().url())

    if (url.pathname.endsWith('/openid-configuration')) {
      return json(route, {
        issuer: ISSUER,
        authorization_endpoint: `${ISSUER}/auth`,
        token_endpoint: `${ISSUER}/token`,
        revocation_endpoint: `${ISSUER}/revoke`,
        end_session_endpoint: `${ISSUER}/logout`,
        jwks_uri: `${ISSUER}/certs`,
      })
    }
    if (url.pathname.endsWith('/auth')) {
      const back = new URL(url.searchParams.get('redirect_uri') ?? '')
      back.searchParams.set('code', 'e2e-code')
      back.searchParams.set('state', url.searchParams.get('state') ?? '')
      return route.fulfill({
        contentType: 'text/html',
        // The empty icon keeps the browser from asking for one that does not exist.
        body: `<!doctype html><link rel="icon" href="data:,"><script>location.replace(${JSON.stringify(back.href)})</script>`,
      })
    }
    if (url.pathname.endsWith('/token')) {
      const access = token(roles)
      return json(route, { access_token: access, id_token: access, token_type: 'Bearer', expires_in: 3600, scope: 'openid' })
    }
    return json(route, {})
  })
}

/** Opens the application and signs in as a person with those roles. */
export async function signIn(page: Page, roles: string[]) {
  await simulateIdentity(page, roles)
  await page.goto('/')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await page.getByRole('banner').waitFor()
}
