import { _electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/*
 * A simulated identity-service, with the cookie of the real one. Every person and identifier is
 * invented. It checks the application, not the service.
 */

const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString('base64url')
const claims = {
  sub: 'aaaaaaaa-0000-4000-8000-000000000001',
  tid: '11111111-1111-4111-8111-111111111111',
  roles: ['DOC'],
  idp: 'keycloak',
}
const session = {
  accessToken: `${encode({ alg: 'RS256' })}.${encode(claims)}.unsigned`,
  tokenType: 'Bearer',
  expiresAt: '2099-01-01T00:00:00Z',
  refreshExpiresAt: '2099-01-02T00:00:00Z',
}
const methods = [
  { id: 'c1111111-1111-4111-8111-111111111111', kind: 'KEYCLOAK', name: 'Keycloak' },
  { id: 'c2222222-2222-4222-8222-222222222222', kind: 'LOCAL', name: 'Cuenta local' },
]

let server: Server
let apiUrl: string
let userData: string
let application: ElectronApplication
let window: Page
/** `path cookie` of every request about a session. */
let seen: string[]
let challenge: string

function simulateIdentity() {
  return createServer((request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname
    let body = ''
    request.on('data', (chunk) => (body += chunk))
    request.on('end', () => {
      const json = (data: object, cookie?: string) => {
        response.writeHead(200, { 'content-type': 'application/json', ...(cookie && { 'set-cookie': cookie }) })
        response.end(JSON.stringify(data))
      }
      const refresh = (value: string) => `mentora_refresh=${value}; Path=/v1/sessions; Max-Age=36000; HttpOnly; Secure`
      if (path.includes('sessions')) seen.push(`${path} ${request.headers.cookie ?? '-'}`)

      if (path === '/v1/login-methods') return json({ methods })
      if (path === '/v1/modules') return json({ institutionName: null, activeModules: [] })
      if (path === '/v1/sessions') return json(session, refresh('first'))
      if (path === '/v1/sessions/renewal' && request.headers.cookie) return json(session, refresh('renewed'))
      if (path === '/v1/redirect-sign-ins/sessions') {
        const { codeVerifier } = JSON.parse(body) as { codeVerifier: string }
        const matches = createHash('sha256').update(codeVerifier).digest('base64url') === challenge
        if (matches) return json(session, refresh('from-provider'))
      }
      if (path === '/v1/sessions/closure') {
        response.writeHead(204, { 'set-cookie': 'mentora_refresh=; Max-Age=0; Path=/v1/sessions' })
        return response.end()
      }
      response.writeHead(path.includes('sessions') ? 401 : 404).end()
    })
  })
}

async function start() {
  application = await _electron.launch({
    args: [join(__dirname, '..')],
    env: {
      ...(process.env as Record<string, string>),
      MENTORA_API_URL: apiUrl,
      MENTORA_USER_DATA: userData,
      // Do not make this copy the program Windows opens for mentorapredict: links.
      MENTORA_SKIP_PROTOCOL: '1',
    },
  })
  // Nothing opens in the browser of the computer: the test only notes the address.
  await application.evaluate(({ shell }) => {
    shell.openExternal = async (url) => void ((globalThis as { opened?: string }).opened = url)
  })
  window = await application.firstWindow()
}

/** Without a session the base address shows the public page, which leads to the sign-in. */
async function openSignIn() {
  await window.getByRole('link', { name: 'Iniciar sesión' }).first().click()
}

async function signInWithLocalAccount() {
  await openSignIn()
  await window.getByRole('button', { name: 'Ingresar con usuario y contraseña' }).click()
  await window.getByLabel('Usuario').fill('docente')
  await window.getByLabel('Contraseña', { exact: true }).fill('una clave de prueba')
  await window.getByRole('button', { name: 'Ingresar', exact: true }).click()
  await expect(window.getByRole('banner')).toBeVisible()
}

test.beforeEach(async () => {
  seen = []
  server = simulateIdentity()
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  apiUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  userData = mkdtempSync(join(tmpdir(), 'mentora-desktop-e2e-'))
  await start()
})

test.afterEach(async () => {
  await application.close()
  server.close()
  rmSync(userData, { recursive: true, force: true })
})

test('a local account keeps its session after closing the application, and signs out', async () => {
  await signInWithLocalAccount()

  // The window has no Node and never sees the refresh token; the disk keeps it encrypted.
  expect(await window.evaluate(() => typeof (globalThis as { require?: unknown }).require)).toBe('undefined')
  expect(await window.evaluate(() => document.cookie + JSON.stringify(localStorage))).not.toContain('first')
  expect(readFileSync(join(userData, 'session.bin'), 'latin1')).not.toContain('first')

  await application.close()
  await start()
  await expect(window.getByRole('banner')).toBeVisible()
  expect(seen).toContain('/v1/sessions/renewal mentora_refresh=first')

  await window.getByRole('button', { name: /Abrir el menú de usuario/ }).click()
  await window.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(window.getByRole('heading', { name: 'Sesión cerrada' })).toBeVisible()
  expect(seen).toContain('/v1/sessions/closure mentora_refresh=renewed')
})

test('Keycloak opens in the browser of the computer and comes back to the application', async () => {
  await openSignIn()
  await window.getByRole('button', { name: 'Ingresar con Keycloak' }).click()
  await expect(window.getByText('Continúe en el navegador')).toBeVisible()

  const opened = new URL((await application.evaluate(() => (globalThis as { opened?: string }).opened))!)
  expect(opened.origin + opened.pathname).toBe(`${apiUrl}/v1/redirect-sign-ins`)
  expect(opened.searchParams.get('returnUri')).toBe('mentorapredict://callback')
  challenge = opened.searchParams.get('codeChallenge')!

  // What Windows does when the browser follows the link: it starts the application with it.
  await application.evaluate(({ app }) => {
    app.emit('second-instance', {}, ['MentoraPredict.exe', 'mentorapredict://callback?code=e2e-code'], '.')
  })
  await expect(window.getByRole('banner')).toBeVisible()
})

test('the shared web shell fits 1280 and 1920 without overflow and never installs a second application', async () => {
  const workerRequests: string[] = []
  window.on('request', (request) => {
    if (request.url().endsWith('/sw.js')) workerRequests.push(request.url())
  })
  await window.reload()
  await expect(window.getByRole('heading', { level: 1 })).toContainText('Las señales ya están en el aula')
  const cdp = await application.context().newCDPSession(window)
  const widths = [
    [1280, 800],
    [1920, 1080],
  ] as const
  const fit = async (width: number, height: number) => {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    })
    await expect.poll(() => window.evaluate(() => globalThis.innerWidth)).toBe(width)
    const overflow = await window.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, `pixels wider than the ${width} px window`).toBeLessThanOrEqual(0)
  }

  for (const [width, height] of widths) await fit(width, height)

  // The desktop window already is the installed application: the web must not offer another copy or register a worker.
  await window.evaluate(() => {
    globalThis.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true }))
  })
  await expect(window.getByText('Instale MentoraPredict en este equipo')).toHaveCount(0)

  await fit(1280, 800)
  await signInWithLocalAccount()
  for (const [width, height] of widths) await fit(width, height)

  expect(
    await window.evaluate(() => Object.keys((globalThis as { mentoraDesktop?: object }).mentoraDesktop ?? {}).sort()),
  ).toEqual(['openSignIn', 'returnUri'])
  expect(
    await window.evaluate(() => [
      typeof (globalThis as { require?: unknown }).require,
      typeof (globalThis as { process?: unknown }).process,
    ]),
  ).toEqual(['undefined', 'undefined'])
  expect(workerRequests).toEqual([])
})
