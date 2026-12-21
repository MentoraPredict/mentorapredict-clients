import { expect, expectAccessible, test } from '@mentorapredict/e2e/fixtures'
import { signIn, simulateIdentity } from './support/identity'

// Functional tests with a simulated sign-in and API: they cannot run against a deployed environment.
test.skip(!!process.env.E2E_BASE_URL, 'needs the simulated sign-in')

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
