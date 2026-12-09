import { describe, expect, it } from 'vitest'
import { readAccessClaims } from './claims'
import { ROLE_COLORS, roleColors } from './role-colors'
import { resolveAccess, roleLabel, type CustomRole } from './roles'

const CUSTOM: CustomRole = 'CUSTOM:0f8fad5b-d9cb-469f-a165-70867728950e'

/** A token with the given payload. The header and the signature are never read. */
function token(payload: unknown) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  const base64 = btoa(String.fromCharCode(...bytes))
  return `header.${base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.signature`
}

describe('readAccessClaims', () => {
  it('reads the claims, also with characters outside ASCII', () => {
    const claims = readAccessClaims(token({ sub: 'usuario-ñ', roles: ['DOC'], tid: 't', idp: 'i', acr: '2' }))

    expect(claims).toEqual({ sub: 'usuario-ñ', roles: ['DOC'], tid: 't', idp: 'i', acr: '2' })
  })

  it('ignores roles and texts of the wrong type', () => {
    expect(readAccessClaims(token({ sub: 's', roles: ['DOC', 7], tid: '' }))).toMatchObject({
      roles: ['DOC'],
      tid: undefined,
    })
    expect(readAccessClaims(token({ sub: 's', roles: 'DOC' })).roles).toEqual([])
  })

  it('rejects what is not a token with a subject', () => {
    expect(() => readAccessClaims('abc')).toThrow('not a JWT')
    expect(() => readAccessClaims(token({ roles: [] }))).toThrow('no subject')
  })
})

describe('resolveAccess', () => {
  const claims = (roles: string[], tid?: string) => ({ sub: 's', roles, tid })

  it('grants the roles of the institution in the order of the catalogue', () => {
    expect(resolveAccess(claims([CUSTOM, 'EST', 'ADM', 'other'], 't'))).toEqual({
      kind: 'institution',
      roles: ['ADM', 'EST', CUSTOM],
    })
  })

  it('grants nothing of an institution without exactly one institution', () => {
    expect(resolveAccess(claims(['ADM']))).toEqual({ kind: 'none' })
  })

  it('sends platform roles to their own console', () => {
    expect(resolveAccess(claims(['PLT_SUPPORT']))).toEqual({ kind: 'platform' })
  })

  it('does not accept a badly formed custom role', () => {
    expect(resolveAccess(claims(['CUSTOM:abc'], 't'))).toEqual({ kind: 'none' })
  })
})

describe('role names and colours', () => {
  it('names and colours base and custom roles', () => {
    expect(roleLabel('DOC')).toBe('Docente')
    expect(roleLabel(CUSTOM)).toBe('Rol personalizado')
    expect(roleColors('DOC')).toBe(ROLE_COLORS.DOC)
    expect(roleColors(CUSTOM)).toBe(ROLE_COLORS.CUSTOM)
  })
})
