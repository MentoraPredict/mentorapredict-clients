import { describe, expect, it } from 'vitest'
import { safeReturnTo } from './returnTo'

describe('safeReturnTo', () => {
  it('keeps the paths of this application', () => {
    expect(safeReturnTo('/usuarios')).toBe('/usuarios')
    expect(safeReturnTo('/aulas?curso=3#tareas')).toBe('/aulas?curso=3#tareas')
  })

  it.each([
    ['an external address', 'https://evil.example/'],
    ['a protocol-relative address', '//evil.example'],
    ['a backslash trick', '/\\evil.example'],
    ['a relative path', 'usuarios'],
    ['nothing', undefined],
    ['the callback itself', '/callback?code=1'],
    ['the signed-out page', '/sesion-cerrada'],
  ])('replaces %s with the home page', (_name, value) => {
    expect(safeReturnTo(value)).toBe('/')
  })
})
