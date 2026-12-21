import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'
import { openOption, signIn, simulateIdentity } from './support/identity'

// Functional tests with a simulated sign-in and API: they cannot run against a deployed environment.
test.skip(!!process.env.E2E_BASE_URL, 'needs the simulated sign-in')

test('an administrator signs in and reaches the access providers', async ({ page }) => {
  await page.route('**/api/v1/access-providers', (route) =>
    route.fulfill({
      json: {
        providers: [
          { id: 'a1111111-1111-4111-8111-111111111111', kind: 'KEYCLOAK', name: 'Cuentas propias', enabled: true, available: true },
        ],
      },
    }),
  )
  // "Configuración" opens on the data of the institution: without an answer the proxy replies 502 and the console shows it.
  await page.route('**/api/v1/institution', (route) =>
    route.fulfill({
      json: { name: 'Unidad Educativa de Prueba', amie: null, funding: 'FISCAL', regime: 'SIERRA_AMAZONIA', district: null, area: 'URBANA' },
    }),
  )
  await page.route('**/api/v1/institution/history', (route) => route.fulfill({ json: { entries: [] } }))
  await signIn(page, ['ADM'])

  const applications = page.getByRole('region', { name: 'Aplicaciones' })
  await expect(applications).toBeVisible()
  await expectAccessible(page)

  await applications.locator('a[href="/settings"]').click()
  // "Métodos de acceso" is an option inside "Configuración".
  await expect(page.getByRole('heading', { name: 'Datos de la institución', level: 1 })).toBeVisible()
  await openOption(page, '/settings/access-methods')

  await expect(page.getByRole('heading', { name: 'Métodos de acceso', level: 1 })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Cuentas propias', exact: true })).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)

  // Not a 404: the browser writes it in the console, and the tests do not allow errors there.
  const connection = '**/api/v1/keycloak-configuration'
  await page.route(connection, (route) =>
    route.fulfill({ json: { baseUrl: 'http://keycloak:8080', publicUrl: 'http://localhost:8180', realm: 'mentora', clientId: 'identity-service' } }),
  )
  await page.route(`${connection}/history`, (route) => route.fulfill({ json: { entries: [] } }))
  // A Keycloak provider opens the connection of the institution from the table.
  await page.getByRole('link', { name: 'Cuentas propias', exact: true }).click()
  await expect(page.getByLabel('Secreto del cliente')).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)
})

test('a teacher is not offered the administration of access', async ({ page }) => {
  await signIn(page, ['DOC'])

  const applications = page.getByRole('region', { name: 'Aplicaciones' })
  await expect(applications).toBeVisible()
  await expect(applications.locator('a[href="/settings"]')).toHaveCount(0)
})

test('the session survives a reload and ends when the person signs out', async ({ page }) => {
  await signIn(page, ['DOC'])
  await page.reload()
  await expect(page.getByRole('banner')).toBeVisible()

  await page.getByRole('button', { name: /Abrir el menú de usuario/ }).click()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()

  await expect(page.getByRole('heading', { name: 'Sesión cerrada' })).toBeVisible()
  await page.getByRole('link', { name: 'Volver a iniciar sesión' }).click()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
})

test('a denied access shows a generic message and a way to try again', async ({ page }) => {
  await simulateIdentity(page, ['DOC'], { denied: true })
  await page.goto('/login')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  await expect(page.getByRole('heading', { name: 'No pudimos iniciar su sesión' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Reintentar' }).click()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
})
