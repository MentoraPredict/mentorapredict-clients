import { searchOptions } from './search'

const addresses = (role: 'ADM' | 'DOC', query: string) => searchOptions(role, query).map((option) => option.href)

describe('search of options', () => {
  it('ignores accents and capitals', () => {
    expect(addresses('ADM', 'SESIÓN')).toContain('/usuarios/sesiones')
    expect(addresses('ADM', 'sesion')).toContain('/usuarios/sesiones')
  })

  it('only finds what the role has', () => {
    expect(addresses('DOC', 'sesiones')).not.toContain('/usuarios/sesiones')
    expect(addresses('DOC', 'asistencia')).toContain('/asistencia')
    // An application without screens is not offered.
    expect(addresses('DOC', 'calificaciones')).toEqual([])
  })

  it('always finds the own account', () => {
    expect(addresses('DOC', 'correo')).toContain('/perfil/correo')
  })

  it('offers password changes only to local accounts', () => {
    expect(searchOptions('DOC', 'contraseña', 'propio').map((item) => item.href)).toContain('/perfil/contrasena')
    expect(searchOptions('DOC', 'contraseña', 'keycloak').map((item) => item.href)).not.toContain('/perfil/contrasena')
  })

  it('finds nothing without a text', () => {
    expect(searchOptions('ADM', '   ')).toEqual([])
  })
})
