import { describe, expect, it } from 'vitest'
import { readAccessClaims } from './claims'

const token = (payload: object) => {
  const json = new TextEncoder().encode(JSON.stringify(payload))
  const base64 = btoa(String.fromCharCode(...json))
  return `header.${base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.signature`
}

describe('readAccessClaims', () => {
  it('reads the claims of the contract', () => {
    expect(
      readAccessClaims(token({ sub: 'u1', roles: ['DOC', 'REP'], tid: 't1', idp: 'propio', ñ: 'á' })),
    ).toEqual({ sub: 'u1', roles: ['DOC', 'REP'], tid: 't1', idp: 'propio', acr: undefined })
  })

  it('reads who is signed in, and only a photo over an encrypted connection', () => {
    const photo = 'https://idp.test/photo.png'
    expect(readAccessClaims(token({ sub: 'u1', name: 'María López', picture: photo }))).toMatchObject({ name: 'María López', picture: photo })
    expect(readAccessClaims(token({ sub: 'u1', picture: 'http://idp.test/photo.png' })).picture).toBeUndefined()
  })

  it('ignores roles that are not text', () => {
    expect(readAccessClaims(token({ sub: 'u1', roles: ['ADM', 7, null] })).roles).toEqual(['ADM'])
  })

  it('uses no roles when the claim is missing or is not a list', () => {
    expect(readAccessClaims(token({ sub: 'u1' })).roles).toEqual([])
    expect(readAccessClaims(token({ sub: 'u1', roles: 'ADM' })).roles).toEqual([])
  })

  it('rejects a token without a subject or that is not a JWT', () => {
    expect(() => readAccessClaims(token({ roles: ['ADM'] }))).toThrow()
    expect(() => readAccessClaims('not-a-jwt')).toThrow()
  })
})
