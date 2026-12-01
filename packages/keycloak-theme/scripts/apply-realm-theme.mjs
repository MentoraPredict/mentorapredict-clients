#!/usr/bin/env node
// Turns the "mentora" theme on in the LOCAL Keycloak: login theme, Spanish as the only language and
// the name of the institution shown under the logo. It is a development shortcut. In QA and
// production the same values belong in the realm file of mentorapredict-services.
//
//   node scripts/apply-realm-theme.mjs --display-name "Unidad Educativa Ejemplo"
//   node scripts/apply-realm-theme.mjs --reset        (back to the Keycloak theme)
//
// The administrator comes from KEYCLOAK_ADMIN_USERNAME / KEYCLOAK_ADMIN_PASSWORD in the environment
// or from the .env of mentorapredict-services (--env <path>). It refuses any address that is not
// this machine and never prints the credentials.

import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'

const { values } = parseArgs({
  options: {
    env: { type: 'string' },
    url: { type: 'string' },
    'display-name': { type: 'string', default: 'MentoraPredict' },
    reset: { type: 'boolean', default: false },
  },
})

const readEnvFile = (path) =>
  Object.fromEntries(
    readFileSync(path, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.trim().startsWith('#'))
      .map((line) => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()]),
  )

const sibling = resolve(import.meta.dirname, '../../../../mentorapredict-services/.env')
const envPath = values.env ? resolve(values.env) : existsSync(sibling) ? sibling : null
const settings = { ...(envPath ? readEnvFile(envPath) : {}), ...process.env }

const baseUrl = values.url ?? `http://localhost:${settings.KEYCLOAK_PORT || '8180'}`
if (!['localhost', '127.0.0.1'].includes(new URL(baseUrl).hostname)) {
  console.error('Refused: this script only talks to a Keycloak on this machine.')
  process.exit(1)
}
if (!settings.KEYCLOAK_ADMIN_PASSWORD) {
  console.error('KEYCLOAK_ADMIN_PASSWORD is missing. Pass --env <path to the .env of mentorapredict-services>.')
  process.exit(1)
}

const call = async (path, init = {}, token) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...init.headers },
  }).catch(() => null)
  if (!response) throw new Error(`Keycloak does not answer at ${baseUrl}. Is it running?`)
  return response
}

const login = await call('/realms/master/protocol/openid-connect/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    grant_type: 'password',
    client_id: 'admin-cli',
    username: settings.KEYCLOAK_ADMIN_USERNAME || 'admin',
    password: settings.KEYCLOAK_ADMIN_PASSWORD,
  }),
})
if (!login.ok) throw new Error(`The administrator could not sign in (${login.status}).`)
const { access_token: token } = await login.json()

const realm = await (await call('/admin/realms/mentora', {}, token)).json()
const next = values.reset
  ? { ...realm, loginTheme: null }
  : {
      ...realm,
      loginTheme: 'mentora',
      displayName: values['display-name'],
      displayNameHtml: values['display-name'],
      internationalizationEnabled: true,
      supportedLocales: ['es'],
      defaultLocale: 'es',
    }

const saved = await call(
  '/admin/realms/mentora',
  { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) },
  token,
)
if (!saved.ok) throw new Error(`The realm was not updated (${saved.status}).`)
console.log(values.reset ? 'The realm uses the Keycloak theme again.' : `The realm uses the "mentora" theme (${values['display-name']}).`)
