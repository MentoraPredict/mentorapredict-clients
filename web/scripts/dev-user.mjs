#!/usr/bin/env node
// Creates (or deletes) a fictitious user in the LOCAL Keycloak, to try the web application.
// The realm of mentorapredict-services has no users, so without one nobody can sign in.
//
//   node web/scripts/dev-user.mjs --roles ADM,DOC
//   node web/scripts/dev-user.mjs --roles ADM,DOC --tid <identifier of the installation>
//   node web/scripts/dev-user.mjs --delete dev-abc123
//
// identity-service only grants the roles when --tid is the identifier of its installation (see its
// README). Without --tid the user gets an invented one, enough to try the web without that service.
//
// It reads the local administrator from the environment (KEYCLOAK_ADMIN_USERNAME and
// KEYCLOAK_ADMIN_PASSWORD) or from the .env of mentorapredict-services (--env <path>, or ../
// mentorapredict-services/.env when it sits next to this repository). It refuses any address that is
// not this machine and prints the generated password once.

import { randomBytes, randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'

const ROLES = ['ADM', 'AUT', 'SEC', 'INS', 'DOC', 'EST', 'REP', 'DEC', 'FIN', 'CTE']

const { values } = parseArgs({
  options: {
    roles: { type: 'string', default: 'ADM' },
    tid: { type: 'string' },
    env: { type: 'string' },
    url: { type: 'string' },
    delete: { type: 'string' },
  },
})

const readEnvFile = (path) =>
  Object.fromEntries(
    readFileSync(path, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('=') && !line.trim().startsWith('#'))
      .map((line) => [line.slice(0, line.indexOf('=')).trim(), line.slice(line.indexOf('=') + 1).trim()]),
  )

const sibling = resolve(import.meta.dirname, '../../../mentorapredict-services/.env')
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

const roles = values.roles.split(',').map((role) => role.trim())
const unknown = roles.filter((role) => !ROLES.includes(role))
if (unknown.length > 0) {
  console.error(`Unknown roles: ${unknown.join(', ')}. Use: ${ROLES.join(', ')}.`)
  process.exit(1)
}

// An empty value is rejected too: it means that reading the identifier failed.
const installation = values.tid?.trim().toLowerCase()
if (installation !== undefined && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(installation)) {
  console.error('--tid must be the identifier of the installation, a UUID.')
  process.exit(1)
}
const tid = installation ?? randomUUID()

const request = async (path, init = {}, token) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...init.headers },
  }).catch(() => null)
  if (!response) throw new Error(`Keycloak does not answer at ${baseUrl}. Is it running?`)
  return response
}

const tokenResponse = await request('/realms/master/protocol/openid-connect/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    grant_type: 'password',
    client_id: 'admin-cli',
    username: settings.KEYCLOAK_ADMIN_USERNAME || 'admin',
    password: settings.KEYCLOAK_ADMIN_PASSWORD,
  }),
})
if (!tokenResponse.ok) throw new Error(`The administrator could not sign in (${tokenResponse.status}).`)
const { access_token: token } = await tokenResponse.json()
const json = { 'Content-Type': 'application/json' }

const findUser = async (username) => {
  const response = await request(`/admin/realms/mentora/users?username=${encodeURIComponent(username)}&exact=true`, {}, token)
  return (await response.json())[0]
}

if (values.delete) {
  const user = await findUser(values.delete)
  if (!user) throw new Error(`There is no user ${values.delete}.`)
  await request(`/admin/realms/mentora/users/${user.id}`, { method: 'DELETE' }, token)
  console.log(`Deleted ${values.delete}.`)
  process.exit(0)
}

const username = `dev-${randomBytes(3).toString('hex')}`
const password = randomBytes(12).toString('base64url')

const created = await request(
  '/admin/realms/mentora/users',
  {
    method: 'POST',
    headers: json,
    body: JSON.stringify({
      username,
      email: `${username}@example.com`,
      firstName: 'Usuario',
      lastName: 'De prueba',
      enabled: true,
      emailVerified: true,
      // The institution of the token. Only administrators can edit it.
      attributes: { tid: [tid] },
      credentials: [{ type: 'password', value: password, temporary: false }],
    }),
  },
  token,
)
if (created.status !== 201) throw new Error(`The user was not created (${created.status}).`)
const userId = created.headers.get('location').split('/').pop()

const definitions = await Promise.all(
  roles.map(async (role) => (await request(`/admin/realms/mentora/roles/${role}`, {}, token)).json()),
)
await request(`/admin/realms/mentora/users/${userId}/role-mappings/realm`, {
  method: 'POST',
  headers: json,
  body: JSON.stringify(definitions),
}, token)

console.log(`
User:      ${username}
Password:  ${password}
Roles:     ${roles.join(', ')}
Tid:       ${tid}${installation ? '' : ' (invented: identity-service will answer 403, see --tid)'}

Sign in at http://localhost:5173. To delete it:
  node web/scripts/dev-user.mjs --delete ${username}
`)
