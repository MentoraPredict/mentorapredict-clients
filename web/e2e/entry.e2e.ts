import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'
import { simulateLoginMethods } from './support/identity'

// "@smoke" tests only read and need no account: they can check a deployed environment.
test('the sign-in page offers the sign-in and is accessible @smoke', async ({ page }) => {
  await simulateLoginMethods(page)
  await page.goto('/login')

  await expect(page.getByRole('heading', { name: 'Portal de gestión escolar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled()
  await expectNoSideScroll(page)
  await expectAccessible(page)
})
