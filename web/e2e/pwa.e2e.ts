import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'
import type { Page } from '@playwright/test'
import { signIn } from './support/identity'

// Checks the compiled application: manifest, service worker and offline shell.
test.skip(!!process.env.E2E_BASE_URL, 'needs the local production build')

interface ManifestIcon {
  src: string
  sizes: string
  type: string
  purpose?: string
}

interface WebManifest {
  name: string
  short_name: string
  display: string
  start_url: string
  scope: string
  theme_color: string
  background_color: string
  lang: string
  icons: ManifestIcon[]
}

/** Waits until the service worker has precached the shell and controls the page. */
async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  if (!(await page.evaluate(() => navigator.serviceWorker.controller !== null))) {
    await page.reload()
  }
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
}

test('the built web offers an installable manifest, its icons and an active service worker', async ({
  page,
  context,
}) => {
  await page.goto('/welcome')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Las señales ya están en el aula')

  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#103961')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/icons/apple-touch-icon.png',
  )
  const manifestLink = page.locator('link[rel="manifest"]')
  await expect(manifestLink).toHaveAttribute('href', '/manifest.webmanifest')
  const href = await manifestLink.getAttribute('href')
  const manifestUrl = new URL(href!, page.url())

  const manifest = await page.evaluate(async (url) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`The manifest answered ${response.status}`)
    return (await response.json()) as WebManifest
  }, manifestUrl.href)

  expect(manifest).toMatchObject({
    name: 'MentoraPredict',
    short_name: 'MentoraPredict',
    display: 'standalone',
    theme_color: '#103961',
    background_color: '#f3f5f9',
    lang: 'es-EC',
  })
  expect(new URL(manifest.start_url, manifestUrl).href).toBe(new URL('/', page.url()).href)
  expect(new URL(manifest.scope, manifestUrl).href).toBe(new URL('/', page.url()).href)
  for (const expected of [
    { sizes: '192x192', purpose: 'any' },
    { sizes: '512x512', purpose: 'any' },
    { sizes: '512x512', purpose: 'maskable' },
  ]) {
    expect(manifest.icons).toContainEqual(expect.objectContaining({ ...expected, type: 'image/png' }))
  }
  for (const icon of manifest.icons) {
    const answer = await page.evaluate(async (url) => {
      const response = await fetch(url)
      return { ok: response.ok, status: response.status, type: response.headers.get('content-type') }
    }, new URL(icon.src, manifestUrl).href)
    expect(answer, icon.src).toEqual({ ok: true, status: 200, type: 'image/png' })
  }

  await waitForServiceWorker(page)
  expect(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toMatch(/\/sw\.js$/)

  // The same checks the browser runs before offering to install the application.
  const cdp = await context.newCDPSession(page)
  const appManifest = await cdp.send('Page.getAppManifest')
  expect(appManifest.errors).toEqual([])
  expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([])

  // The install invitation is part of the shared shell and uses the event of the browser.
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    Object.assign(event, {
      prompt: async () => undefined,
      userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
    })
    window.dispatchEvent(event)
  })
  await expect(page.getByText('Instale MentoraPredict en este equipo')).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Instalar aplicación' }).click()
  await expect(page.getByText('Instale MentoraPredict en este equipo')).toHaveCount(0)
})

test('the shell opens offline and explains that the session cannot be verified', async ({ page, context }) => {
  test.setTimeout(90_000)
  await signIn(page, ['DOC'])
  await waitForServiceWorker(page)

  // Without a valid renewal from identity-service, opening the installed shell must not show a
  // generic sign-in failure. A successful empty answer keeps the browser from logging the expected
  // network failure of the simulated offline request; navigator.onLine is still false.
  await page.route('**/api/v1/sessions/renewal', (route) => route.fulfill({ json: {} }))
  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { name: 'Sin conexión' })).toBeVisible()
  await expect(
    page.getByText(
      'No pudimos verificar su sesión porque este equipo no tiene conexión. Revise la red y vuelva a intentar.',
    ),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)
  await context.setOffline(false)
})
