import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'
import { simulateLoginMethods } from './support/identity'

// "@smoke" tests only read and need no account: they can check a deployed environment.
test('the base address shows the public page, which leads to the sign-in @smoke', async ({ page }) => {
  await simulateLoginMethods(page)
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Las señales ya están en el aula')
  await page.getByRole('link', { name: 'Iniciar sesión' }).first().click()
  await expect(page).toHaveURL(/\/login$/)
})

test('the sign-in page offers the sign-in and is accessible @smoke', async ({ page }) => {
  await simulateLoginMethods(page)
  await page.goto('/login')

  await expect(page.getByRole('heading', { name: 'Portal de gestión escolar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled()
  await expectNoSideScroll(page)
  await expectAccessible(page)
})
