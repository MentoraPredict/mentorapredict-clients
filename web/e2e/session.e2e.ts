import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'
import { signIn, simulateIdentity } from './support/identity'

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
  await signIn(page, ['ADM'])

  const applications = page.getByRole('region', { name: 'Aplicaciones' })
  await expect(applications).toBeVisible()
  await expectAccessible(page)

  await applications.locator('a[href="/metodos-de-acceso"]').click()

  await expect(page.getByRole('heading', { name: 'Métodos de acceso', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Cuentas propias' })).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)

  // Not a 404: the browser writes it in the console, and the tests do not allow errors there.
  await page.route('**/api/v1/keycloak-configuration', (route) =>
    route.fulfill({ json: { baseUrl: 'http://keycloak:8080', publicUrl: 'http://localhost:8180', realm: 'mentora', clientId: 'identity-service' } }),
  )
  await page.route('**/api/v1/keycloak-configuration/history', (route) => route.fulfill({ json: { entries: [] } }))
  // The side bar on a wide screen, the bottom one on a phone.
  await page.locator('a[href="/metodos-de-acceso/conexion-keycloak"]').filter({ visible: true }).click()
  await expect(page.getByLabel('Secreto del cliente')).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)
})

test('a teacher is not offered the administration of access', async ({ page }) => {
  await signIn(page, ['DOC'])

  const applications = page.getByRole('region', { name: 'Aplicaciones' })
  await expect(applications).toBeVisible()
  await expect(applications.locator('a[href="/metodos-de-acceso"]')).toHaveCount(0)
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
  await page.goto('/')
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  await expect(page.getByRole('heading', { name: 'No pudimos iniciar su sesión' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Reintentar' }).click()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeVisible()
})
