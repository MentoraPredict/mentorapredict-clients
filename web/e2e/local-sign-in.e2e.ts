import { expect, test } from '@mentorapredict/e2e/fixtures'

test('local account changes the temporary password at first sign-in', async ({ page, pageErrors }) => {
  const claims = Buffer.from(JSON.stringify({ sub: 'user', tid: 'tenant', roles: ['DOC'], idp: 'propio' })).toString('base64url')
  const requests: Record<string, unknown>[] = []
  await page.route('**/api/v1/login-methods', (route) => route.fulfill({ json: { methods: [{ id: 'local', kind: 'LOCAL', name: 'Cuenta local' }] } }))
  await page.route('**/api/v1/sessions', async (route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>
    requests.push(body)
    if (!body.newPassword) return route.fulfill({ status: 403 })
    return route.fulfill({ json: { accessToken: `header.${claims}.signature`, tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z', refreshExpiresAt: '2099-01-02T00:00:00Z' } })
  })
  await page.route('**/api/v1/modules', (route) => route.fulfill({ json: { institutionName: null, activeModules: [] } }))
  await page.goto('/login')
  await page.getByLabel('Usuario').fill('maria')
  await page.getByLabel('Contraseña', { exact: true }).fill('temporal')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByText('Cambie su contraseña temporal')).toBeVisible()
  await page.getByLabel('Nueva contraseña', { exact: true }).fill('nuevasegura')
  await page.getByLabel('Confirme la nueva contraseña').fill('nuevasegura')
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page.getByRole('banner')).toBeVisible()
  pageErrors.splice(0, pageErrors.length, ...pageErrors.filter((error) => !error.includes('status of 403')))
  expect(requests).toEqual([
    { methodId: 'local', username: 'maria', password: 'temporal', client: 'WEB' },
    { methodId: 'local', username: 'maria', password: 'temporal', newPassword: 'nuevasegura', client: 'WEB' },
  ])
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('temporal')
})
