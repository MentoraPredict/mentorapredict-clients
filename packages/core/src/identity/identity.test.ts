import { describe, expect, it, vi } from 'vitest'
import type { ApiClient } from '../api'
import * as identity from './api'
import { FAILURE_TEXTS, isRetryable } from './failures'
import { isEmail, isUuid } from './validation'

describe('identity calls', () => {
  const send = vi.fn(async () => ({ ok: true as const, status: 200, data: {} }))
  const api = { send } as unknown as ApiClient

  it.each([
    ['createAccount', () => identity.createAccount(api, { personId: 'p', email: 'a@b.test' }), 'POST', '/v1/accounts'],
    ['getAccessProviders', () => identity.getAccessProviders(api), 'GET', '/v1/access-providers'],
    ['addAccessProvider', () => identity.addAccessProvider(api, { kind: 'OIDC', name: 'n' }), 'POST', '/v1/access-providers'],
    ['configureAccessProviders', () => identity.configureAccessProviders(api, { providers: [] }), 'PUT', '/v1/access-providers'],
    ['listPermissions', () => identity.listPermissions(api), 'GET', '/v1/permissions'],
    ['listRoles', () => identity.listRoles(api), 'GET', '/v1/roles'],
    ['createRole', () => identity.createRole(api, { name: 'n', permissions: [] }), 'POST', '/v1/roles'],
    // The identifiers are encoded: they cannot change the path.
    ['revokeUserSessions', () => identity.revokeUserSessions(api, 'a/b'), 'POST', '/v1/users/a%2Fb/session-revocations'],
    ['readUserRoles', () => identity.readUserRoles(api, 'u'), 'GET', '/v1/users/u/roles'],
    ['assignUserRole', () => identity.assignUserRole(api, 'u', 'CUSTOM:1'), 'PUT', '/v1/users/u/roles/CUSTOM%3A1'],
    ['removeUserRole', () => identity.removeUserRole(api, 'u', '../x'), 'DELETE', '/v1/users/u/roles/..%2Fx'],
  ])('%s calls its route', async (_name, call, method, path) => {
    send.mockClear()

    await call()

    expect(send.mock.calls[0]?.slice(0, 2)).toEqual([method, path])
  })
})

describe('failures', () => {
  it('has a text for each failure', () => {
    for (const text of Object.values(FAILURE_TEXTS)) {
      expect(text.title).not.toBe('')
      expect(text.body).not.toBe('')
    }
  })

  it('repeats only what can be overcome', () => {
    expect(isRetryable('unavailable')).toBe(true)
    expect(isRetryable('unexpected')).toBe(true)
    expect(isRetryable('forbidden')).toBe(false)
  })
})

describe('validation', () => {
  it('recognises identifiers', () => {
    expect(isUuid('0f8fad5b-d9cb-469f-a165-70867728950e')).toBe(true)
    expect(isUuid('0f8fad5b')).toBe(false)
  })

  it('catches typing mistakes in an address', () => {
    expect(isEmail('persona@example.test')).toBe(true)
    expect(isEmail('persona@example')).toBe(false)
    expect(isEmail(`${'a'.repeat(250)}@b.test`)).toBe(false)
  })
})
