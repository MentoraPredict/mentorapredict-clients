import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'

// "@smoke" tests only read and need no account: they can check a deployed environment.
test('the entry page offers the sign-in and is accessible @smoke', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Portal de gestión escolar' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toBeEnabled()
  await expectNoSideScroll(page)
  await expectAccessible(page)
})
