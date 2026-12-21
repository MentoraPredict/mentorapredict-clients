import { isBaseRole } from '../roles'
import type { DemoReply } from '../tenant/demo'
import { createAccessDemo } from './accessDemo'
import { ceilingOf, customRoleCatalogue, permissionsOfRole, scopesOf } from './permissionGroups'
import type { PermissionGrant, Role, UserItem, UserProfileChange } from './api'
import { joinName, splitName, type NameParts } from './names'
import { isPictureSource } from './picture'

const reply = (status: number, body: unknown = null): DemoReply => ({ status, body })

const MAX_NAME = 80

type NewUser = Pick<UserItem, 'name' | 'method' | 'roles'> & { email?: string; parts?: NameParts }

type RoleBody = { name?: unknown; permissions?: unknown }

const trimmed = (text: string | undefined) => text?.trim() ?? ''

/** The name and the picture as asked, without spaces around them, or null when they cannot be kept. */
function readProfile(body: Partial<UserProfileChange> | undefined) {
  const asked = {
    firstName: trimmed(body?.firstName),
    secondName: trimmed(body?.secondName),
    surname: trimmed(body?.surname),
    picture: trimmed(body?.picture),
  }
  const names = [asked.firstName, asked.secondName, asked.surname]
  if (!asked.firstName || !asked.surname || names.some((part) => part.length > MAX_NAME)) return null
  if (asked.picture && !isPictureSource(asked.picture)) return null
  return asked
}

const SEED: readonly [string, string, UserItem['method'], string[], boolean][] = [
  ['María López', 'maria.lopez@ue-prueba.edu.ec', 'KEYCLOAK', ['ADM', 'DOC'], true],
  ['Carlos Andrade', 'carlos.andrade@ue-prueba.edu.ec', 'KEYCLOAK', ['AUT'], true],
  ['Lucía Paredes', 'lucia.paredes@ue-prueba.edu.ec', 'LOCAL', ['SEC'], true],
  ['Jorge Villacís', 'jorge.villacis@ue-prueba.edu.ec', 'LOCAL', ['INS'], true],
  ['Patricia Cevallos', 'patricia.cevallos@ue-prueba.edu.ec', 'KEYCLOAK', ['DOC'], true],
  ['Andrés Montalvo', 'andres.montalvo@ue-prueba.edu.ec', 'KEYCLOAK', ['DOC'], true],
  ['Gabriela Ortiz', 'gabriela.ortiz@ue-prueba.edu.ec', 'LOCAL', ['DOC', 'DEC'], true],
  ['Fernando Salazar', 'fernando.salazar@ue-prueba.edu.ec', 'KEYCLOAK', ['DOC'], false],
  ['Verónica Játiva', 'veronica.jativa@ue-prueba.edu.ec', 'KEYCLOAK', ['DEC'], true],
  ['Santiago Bravo', 'santiago.bravo@ue-prueba.edu.ec', 'LOCAL', ['FIN'], true],
  ['Daniela Rueda', 'daniela.rueda@ue-prueba.edu.ec', 'KEYCLOAK', ['CTE'], true],
  ['Mateo Guerrero', '', 'LOCAL', ['EST'], true],
  ['Valentina Cruz', '', 'LOCAL', ['EST'], true],
  ['Sebastián Núñez', '', 'LOCAL', ['EST'], true],
  ['Camila Espinosa', '', 'LOCAL', ['EST'], false],
  ['Emilio Torres', '', 'LOCAL', ['EST'], true],
  ['Isabella Chávez', '', 'LOCAL', ['EST'], true],
  ['Rosa Mena', 'rosa.mena@correo.com', 'KEYCLOAK', ['REP'], true],
  ['Héctor Guerrero', 'hector.guerrero@correo.com', 'KEYCLOAK', ['REP'], true],
  ['Elena Cruz', 'elena.cruz@correo.com', 'KEYCLOAK', ['REP'], true],
  ['Tomás Chávez', 'tomas.chavez@correo.com', 'KEYCLOAK', ['REP'], false],
  ['Pablo Reinoso', '', 'LOCAL', [], true],
  ['Soledad Arias', 'soledad.arias@ue-prueba.edu.ec', 'KEYCLOAK', [], true],
  ['Ricardo Yánez', 'ricardo.yanez@ue-prueba.edu.ec', 'KEYCLOAK', ['DOC', 'CTE'], true],
]

const nameParts = ({ firstName, secondName, surname }: NameParts) => ({
  firstName,
  surname,
  ...(secondName ? { secondName } : {}),
})

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * Development and tests only: answers like identity-service for the roles and users of an institution, with
 * invented data that lives in memory. It returns null for any other route.
 */
export function createIdentityDemo() {
  const catalogue = customRoleCatalogue()
  const access = createAccessDemo()
  const roles: Role[] = []
  const users: UserItem[] = []
  const administrators = new Set<string>()
  const direct = new Map<string, { grants: PermissionGrant[]; denials: PermissionGrant[] }>()
  let counter = 0
  let people = 0

  /** The user name is the initials and the surname, with a number if it already exists. */
  const uniqueUsername = (base: string) => {
    let username = base
    for (let number = 2; users.some((user) => user.username === username); number += 1) username = `${base}${number}`
    return username
  }

  const addUser = ({ name, email, method, roles: assigned, parts }: NewUser, active = true): UserItem => {
    people += 1
    const words = plain(name).split(' ', -1).filter(Boolean)
    const base = `${words.slice(0, -1).map((word) => word[0]).join('')}${words.at(-1) ?? 'usuario'}`
    const user: UserItem = {
      userId: `10000000-0000-4000-8000-${String(people).padStart(12, '0')}`,
      username: uniqueUsername(base),
      name,
      ...nameParts(parts ?? splitName(name)),
      roles: assigned,
      method,
      active,
      ...(email ? { email } : {}),
    }
    users.push(user)
    return user
  }

  for (const [name, email, method, assigned, active] of SEED) addUser({ name, email, method, roles: assigned }, active)

  const add = (name: string, permissions: string[]): Role => {
    counter += 1
    const id = `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`
    const role = { id, name, token: `CUSTOM:${id}`, permissions }
    roles.push(role)
    return role
  }

  add('Apoyo de secretaría', ['idn.account.create', 'idn.account.read', 'peo.person.read', 'peo.person.update'])
  add('Consulta de reportes', ['anl.report.read', 'aud.log.read', 'att.attendance.read', 'grd.grade.read'])

  /** The name and the permissions of a role as asked, or the rejection. `own` is the role being edited. */
  function readRole(body: RoleBody | undefined, own?: Role): { name: string; permissions: string[] } | { rejection: DemoReply } {
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const permissions = Array.isArray(body?.permissions) ? (body.permissions as string[]) : []
    if (!name || name.length > MAX_NAME || permissions.length === 0) return { rejection: reply(400) }
    const unknown = permissions.filter((code) => !catalogue.includes(code))
    if (unknown.length > 0) return { rejection: reply(422, { unknownPermissions: unknown }) }
    if (roles.some((item) => item !== own && item.name.toLowerCase() === name.toLowerCase())) return { rejection: reply(409) }
    return { name, permissions: [...permissions] }
  }

  function create(body: RoleBody | undefined): DemoReply {
    const asked = readRole(body)
    return 'rejection' in asked ? asked.rejection : reply(201, add(asked.name, asked.permissions))
  }

  function removeRole(role: Role): DemoReply {
    if (users.some((user) => user.roles.includes(role.token))) return reply(409)
    roles.splice(roles.indexOf(role), 1)
    return reply(204)
  }

  function editRole(role: Role, body: RoleBody | undefined): DemoReply {
    const asked = readRole(body, role)
    if ('rejection' in asked) return asked.rejection
    role.name = asked.name
    role.permissions = asked.permissions
    return reply(200, { ...role })
  }

  /** Editing (PUT) and deleting (DELETE) a custom role. One that somebody holds stays. */
  function ofRole(method: string, roleId: string, body: RoleBody | undefined): DemoReply | null {
    if (method !== 'PUT' && method !== 'DELETE') return null
    const role = roles.find((item) => item.id === roleId)
    if (!role) return reply(404)
    return method === 'DELETE' ? removeRole(role) : editRole(role, body)
  }

  function createLocal(body: { firstName?: string; secondName?: string; surname?: string } | undefined): DemoReply {
    if (!body?.firstName || !body.surname) return reply(400)
    const parts: NameParts = { firstName: body.firstName, surname: body.surname, ...(body.secondName ? { secondName: body.secondName } : {}) }
    const user = addUser({ name: joinName(parts), method: 'LOCAL', roles: [], parts })
    return reply(201, { userId: user.userId, username: user.username, temporaryPassword: 'Temporal-2026' })
  }

  function invite(body: { email?: string } | undefined): DemoReply {
    if (!body?.email) return reply(400)
    const local = body.email.split('@', -1)[0] ?? 'usuario'
    const name = local.replace(/[._]/g, ' ').replace(/\b\p{L}/gu, (letter) => letter.toUpperCase())
    if (users.some((user) => user.email === body.email)) return reply(409)
    const user = addUser({ name, email: body.email, method: 'KEYCLOAK', roles: [] })
    return reply(201, { accountId: user.userId })
  }

  function createAdministrator(body: { username?: string } | undefined): DemoReply {
    const username = body?.username ?? ''
    if (!/^[a-z]+([1-9][0-9]*)?$/.test(username) || username.length < 3) return reply(400)
    const known = users.find((user) => user.username === username)
    if (known && !administrators.has(username)) return reply(409)
    if (!known) {
      const user = addUser({ name: username, method: 'LOCAL', roles: ['ADM'], parts: { firstName: username, surname: username } })
      user.username = username
      administrators.add(username)
    }
    const userId = users.find((user) => user.username === username)!.userId
    return reply(known ? 200 : 201, { userId, username, temporaryPassword: 'Temporal-2026' })
  }

  /** What is kept of a grant or a denial, or null when those scopes cannot be given. */
  function directEntry(effect: 'grants' | 'denials', permission: string, asked: string[]) {
    const ceiling = ceilingOf(permission)
    if (ceiling.length === 0 || asked.some((scope) => !(ceiling as readonly string[]).includes(scope))) return null
    if (effect === 'grants' && (asked.length === 0 || !catalogue.includes(permission))) return null
    return { permission, scopes: asked.length > 0 ? asked : [...ceiling] }
  }

  /** The direct permissions and denials of one user. */
  function permissions(method: string, userId: string, rest: string, body: unknown): DemoReply | null {
    const own = direct.get(userId) ?? { grants: [], denials: [] }
    direct.set(userId, own)
    const answer = () => reply(200, { userId, grants: [...own.grants], denials: [...own.denials] })
    if (rest === 'permissions') return method === 'GET' ? answer() : null
    const match = /^permissions\/(grants|denials)\/(.+)$/.exec(rest)
    if (!match) return null
    const effect = match[1] as 'grants' | 'denials'
    const permission = decodeURIComponent(match[2]!)
    const others = own[effect].filter((item) => item.permission !== permission)
    if (method === 'DELETE') {
      own[effect] = others
      return answer()
    }
    if (method !== 'PUT') return null
    const entry = directEntry(effect, permission, (body as { scopes?: string[] } | undefined)?.scopes ?? [])
    if (!entry) return reply(422)
    own[effect] = [...others, entry].sort((a, b) => a.permission.localeCompare(b.permission))
    return answer()
  }

  /** Changes the name and the picture of one user. */
  function update(userId: string, body: Partial<UserProfileChange> | undefined): DemoReply {
    const user = users.find((item) => item.userId === userId)
    if (!user) return reply(404)
    const asked = readProfile(body)
    if (!asked) return reply(400)
    const { firstName, secondName, surname, picture } = asked
    user.name = joinName({ firstName, secondName, surname })
    user.firstName = firstName
    user.surname = surname
    if (secondName) user.secondName = secondName
    else delete user.secondName
    if (picture) user.picture = picture
    else delete user.picture
    return reply(200, { ...user })
  }

  /** Assigns (PUT) or removes (DELETE) one role of a user. */
  function changeRole(method: string, user: UserItem, role: string): DemoReply | null {
    if (method === 'PUT') {
      if (!isBaseRole(role) && !roles.some((item) => item.token === role)) return reply(422)
      if (!user.roles.includes(role)) user.roles = [...user.roles, role]
    } else if (method === 'DELETE') {
      user.roles = user.roles.filter((item) => item !== role)
    } else {
      return null
    }
    return reply(200, { userId: user.userId, roles: [...user.roles] })
  }

  /** The roles of one user: reading, assigning and removing a role, and closing the sessions. */
  function ofUser(method: string, userId: string, rest: string, body: unknown): DemoReply | null {
    const user = users.find((item) => item.userId === userId)
    if (!user) return reply(404)
    if (rest.startsWith('permissions')) return permissions(method, userId, rest, body)
    if (rest === 'roles' && method === 'GET') return reply(200, { userId: user.userId, roles: [...user.roles] })
    if (rest === 'history' && method === 'GET') return reply(200, { entries: [] })
    if (rest === 'session-revocations' && method === 'POST') {
      return reply(200, { userId: user.userId, revokedAt: new Date().toISOString() })
    }
    if (!rest.startsWith('roles/')) return null
    return changeRole(method, user, decodeURIComponent(rest.slice('roles/'.length)))
  }

  function ownPermissions(): DemoReply {
    const grants = permissionsOfRole('ADM').map((permission) => ({ permission, scopes: [...scopesOf('ADM', permission)] }))
    return reply(200, { version: 'demo', grants, denials: [] })
  }

  /** The routes whose address carries no identifier. */
  const fixedRoutes: Record<string, (body: unknown) => DemoReply> = {
    'GET /v1/users': () => reply(200, { users }),
    'POST /v1/local-accounts': (body) => createLocal(body as Parameters<typeof createLocal>[0]),
    'POST /v1/accounts': (body) => invite(body as Parameters<typeof invite>[0]),
    'POST /v1/administrative-accounts': (body) => createAdministrator(body as Parameters<typeof createAdministrator>[0]),
    'GET /v1/me/permissions': ownPermissions,
    'GET /v1/permissions': () => reply(200, { permissions: catalogue }),
    'GET /v1/roles': () => reply(200, { roles }),
    'POST /v1/roles': (body) => create(body as RoleBody),
  }

  return (method: string, path: string, body?: unknown): DemoReply | null => {
    const one = /^\/v1\/users\/([^/]+)$/.exec(path)
    if (one && method === 'PATCH') return update(decodeURIComponent(one[1]!), body as Partial<UserProfileChange>)
    const ofOne = /^\/v1\/users\/([^/]+)\/(.+)$/.exec(path)
    if (ofOne) return ofUser(method, decodeURIComponent(ofOne[1]!), ofOne[2]!, body)
    const fixed = fixedRoutes[`${method} ${path}`]
    if (fixed) return fixed(body)
    const oneRole = /^\/v1\/roles\/([^/]+)$/.exec(path)
    if (oneRole) return ofRole(method, decodeURIComponent(oneRole[1]!), body as RoleBody)
    return access(method, path, body)
  }
}
