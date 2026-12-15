import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'

// "@smoke" tests only read: they can check a deployed environment.
test('the public page presents the applications and is accessible @smoke', async ({ page }) => {
  await page.goto('/welcome')

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Aplicaciones y descargas' })).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)
})

test('a configured download is offered with its address', async ({ page }) => {
  test.skip(!!process.env.E2E_BASE_URL, 'the address depends on the environment')
  await page.goto('/welcome')

  await expect(page.getByRole('link', { name: 'Descargar APK' })).toHaveAttribute(
    'href',
    'https://descargas.e2e.test/mentorapredict.apk',
  )
  await expect(page.getByRole('link', { name: 'Descargar el instalador' })).toHaveAttribute(
    'href',
    'https://descargas.e2e.test/mentorapredict-setup.exe',
  )
})