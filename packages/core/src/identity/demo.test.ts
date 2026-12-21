import { describe, expect, it } from 'vitest'
import type { UserItem } from './api'
import { createIdentityDemo } from './demo'
import { DEMO_USER_ID } from './demoUser'

const users = (send: ReturnType<typeof createIdentityDemo>) =>
  (send('GET', '/v1/users')!.body as { users: UserItem[] }).users

describe('the users of the demo', () => {
  it('lists invented users with roles, access method and state', () => {
    const list = users(createIdentityDemo())
    expect(list.length).toBeGreaterThan(20)
    expect(new Set(list.map((user) => user.method))).toEqual(new Set(['LOCAL', 'KEYCLOAK']))
    expect(list.some((user) => !user.active)).toBe(true)
    expect(list.some((user) => user.roles.length === 0)).toBe(true)
    expect(new Set(list.map((user) => user.username)).size).toBe(list.length)
    expect(list.find((user) => user.name === 'María López')).toMatchObject({ username: 'mlopez', roles: ['ADM', 'DOC'] })
  })

  it('has the person that the demo signs in, so that "Mi perfil" opens a user that exists', () => {
    const send = createIdentityDemo()
    expect(users(send).find((user) => user.userId === DEMO_USER_ID)).toMatchObject({ name: 'María López' })
  })

  it('creates a local account with the initials and the surname, and a number if it exists', () => {
    const send = createIdentityDemo()
    const body = { personId: 'x', firstName: 'María', surname: 'López' }
    const first = send('POST', '/v1/local-accounts', body)!
    expect(first.status).toBe(201)
    expect(first.body).toMatchObject({ username: 'mlopez2', temporaryPassword: expect.any(String) })
    expect(users(send).at(-1)).toMatchObject({ name: 'María López', method: 'LOCAL', roles: [] })
    expect(send('POST', '/v1/local-accounts', { ...body, secondName: 'Isabel' })!.body).toMatchObject({ username: 'milopez' })
    expect(send('POST', '/v1/local-accounts', { firstName: 'Sin apellido' })!.status).toBe(400)
    expect(send('POST', '/v1/local-accounts', undefined)!.status).toBe(400)
  })

  it('invites by e-mail once', () => {
    const send = createIdentityDemo()
    const reply = send('POST', '/v1/accounts', { personId: 'x', email: 'nuevo.usuario@correo.com' })!
    expect(reply.status).toBe(201)
    expect(users(send).at(-1)).toMatchObject({ name: 'Nuevo Usuario', email: 'nuevo.usuario@correo.com', method: 'KEYCLOAK' })
    expect(send('POST', '/v1/accounts', { personId: 'x', email: 'nuevo.usuario@correo.com' })!.status).toBe(409)
    expect(send('POST', '/v1/accounts', {})!.status).toBe(400)
  })

  it('reads, assigns and removes the roles of a user, and rejects what the server rejects', () => {
    const send = createIdentityDemo()
    const lucia = users(send).find((user) => user.name === 'Lucía Paredes')!
    const base = `/v1/users/${lucia.userId}`
    expect(send('GET', `${base}/roles`)!.body).toEqual({ userId: lucia.userId, roles: ['SEC'] })

    expect(send('PUT', `${base}/roles/DOC`)!.body).toMatchObject({ roles: ['SEC', 'DOC'] })
    expect(send('PUT', `${base}/roles/DOC`)!.body).toMatchObject({ roles: ['SEC', 'DOC'] })
    expect(users(send).find((user) => user.userId === lucia.userId)!.roles).toEqual(['SEC', 'DOC'])
    expect(send('PUT', `${base}/roles/NOPE`)!.status).toBe(422)

    const custom = (send('GET', '/v1/roles')!.body as { roles: { token: string }[] }).roles[0]!.token
    expect(send('PUT', `${base}/roles/${encodeURIComponent(custom)}`)!.body).toMatchObject({ roles: ['SEC', 'DOC', custom] })

    expect(send('DELETE', `${base}/roles/SEC`)!.body).toMatchObject({ roles: ['DOC', custom] })
    expect(send('GET', '/v1/users/no-existe/roles')!.status).toBe(404)
  })

  it('closes the sessions of a user that exists', () => {
    const send = createIdentityDemo()
    const first = users(send)[0]!
    const done = send('POST', `/v1/users/${first.userId}/session-revocations`)!
    expect(done.status).toBe(200)
    expect(done.body).toMatchObject({ userId: first.userId, revokedAt: expect.any(String) })
    expect(send('POST', '/v1/users/no-existe/session-revocations')!.status).toBe(404)
  })
})

describe('the profile of a user in the demo', () => {
  const first = (send: ReturnType<typeof createIdentityDemo>) => users(send)[0]!

  it('changes the name and the picture, and the list shows it', () => {
    const send = createIdentityDemo()
    const user = first(send)
    const answer = send('PATCH', `/v1/users/${user.userId}`, {
      firstName: 'María',
      secondName: 'Fernanda',
      surname: 'López Mora',
      picture: 'https://fotos.example/maria.png',
    })
    expect(answer?.status).toBe(200)
    expect(answer?.body).toMatchObject({ name: 'María Fernanda López Mora', secondName: 'Fernanda', picture: 'https://fotos.example/maria.png' })
    expect(first(send)).toMatchObject({ name: 'María Fernanda López Mora', firstName: 'María', surname: 'López Mora' })

    // Without a second name and a picture, they are removed.
    send('PATCH', `/v1/users/${user.userId}`, { firstName: 'María', surname: 'López' })
    expect(first(send)).not.toHaveProperty('secondName')
    expect(first(send)).not.toHaveProperty('picture')
    expect(first(send).name).toBe('María López')
  })

  it('accepts a small image sent as data', () => {
    const send = createIdentityDemo()
    const path = `/v1/users/${first(send).userId}`
    const picture = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
    expect(send('PATCH', path, { firstName: 'María', surname: 'López', picture })?.body).toMatchObject({ picture })
  })

  it('rejects an empty name, a long one, and a picture that is not an image; and a user that does not exist', () => {
    const send = createIdentityDemo()
    const path = `/v1/users/${first(send).userId}`
    expect(send('PATCH', path, { firstName: ' ', surname: 'López' })?.status).toBe(400)
    expect(send('PATCH', path, { firstName: 'María', surname: 'x'.repeat(81) })?.status).toBe(400)
    expect(send('PATCH', path, { firstName: 'María', surname: 'López', picture: 'http://fotos.example/a.png' })?.status).toBe(400)
    expect(send('PATCH', path, { firstName: 'María', surname: 'López', picture: 'data:text/html;base64,PGgxPg==' })?.status).toBe(400)
    expect(send('PATCH', '/v1/users/no-existe', { firstName: 'María', surname: 'López' })?.status).toBe(404)
    expect(first(send).name).toBe('María López')
  })

  it('keeps the parts of the name when the account is created with them', () => {
    const send = createIdentityDemo()
    send('POST', '/v1/local-accounts', { firstName: 'Ana', secondName: 'María', surname: 'Pérez Mora' })
    expect(users(send).at(-1)).toMatchObject({ name: 'Ana María Pérez Mora', firstName: 'Ana', secondName: 'María', surname: 'Pérez Mora' })
  })
})
