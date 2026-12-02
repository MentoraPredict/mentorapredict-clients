import { describe, expect, it } from 'vitest'
import { resolveAccess, roleLabel } from './roles'

const CUSTOM = 'CUSTOM:3f2b8c1e-5a4d-4e7b-9c0a-1b2c3d4e5f60'

describe('resolveAccess', () => {
  it('gives an institution access with the base roles in catalogue order', () => {
    expect(resolveAccess({ sub: 'u', roles: ['REP', 'DOC'], tid: 't' })).toEqual({
      kind: 'institution',
      roles: ['DOC', 'REP'],
    })
  })

  it('accepts a custom role with a valid identifier', () => {
    expect(resolveAccess({ sub: 'u', roles: [CUSTOM], tid: 't' })).toEqual({
      kind: 'institution',
      roles: [CUSTOM],
    })
    expect(roleLabel(CUSTOM)).toBe('Rol personalizado')
  })

  it('ignores a custom role without a valid identifier', () => {
    expect(resolveAccess({ sub: 'u', roles: ['CUSTOM:admin'], tid: 't' }).kind).toBe('none')
  })

  it('grants nothing without an institution (tid)', () => {
    expect(resolveAccess({ sub: 'u', roles: ['ADM'] }).kind).toBe('none')
  })

  it('sends platform roles to the platform console', () => {
    expect(resolveAccess({ sub: 'u', roles: ['PLT_SUPPORT'] }).kind).toBe('platform')
    expect(resolveAccess({ sub: 'u', roles: ['PLT_ADMIN'], tid: 't' }).kind).toBe('platform')
  })

  it('never turns a platform role into an institution role', () => {
    const access = resolveAccess({ sub: 'u', roles: ['PLT_ADMIN', 'DOC'], tid: 't' })
    expect(access).toEqual({ kind: 'institution', roles: ['DOC'] })
  })

  it('gives no access to unknown roles or an empty list', () => {
    expect(resolveAccess({ sub: 'u', roles: ['ROOT'], tid: 't' }).kind).toBe('none')
    expect(resolveAccess({ sub: 'u', roles: [], tid: 't' }).kind).toBe('none')
  })
})
