import { INSTITUTION_ROLES, type BaseRole } from '@mentorapredict/core/roles'
import { appsOfRole, resolveDestination } from './apps'

const labels = (role: BaseRole) => appsOfRole(role).map((app) => app.label)

describe('applications on a phone', () => {
  it('shows each role its own applications', () => {
    expect(labels('DOC')).toEqual(['Mis aulas', 'Asistencia', 'Calificaciones', 'Ayuda'])
    expect(labels('REP')).toEqual(['Familia', 'Libreta', 'Asistencia', 'Ayuda'])
  })

  it('leaves the configuration of the institution to the web, except the support approval', () => {
    expect(labels('ADM')).toEqual(['Usuarios', 'Módulos', 'Configuración', 'Auditoría', 'Ayuda'])
  })

  it('gives every role at least the help', () => {
    for (const role of Object.keys(INSTITUTION_ROLES) as BaseRole[]) expect(labels(role)).toContain('Ayuda')
  })

  it('opens only the addresses of the role', () => {
    expect(resolveDestination(['usuarios', 'sesiones'], 'ADM').kind).toBe('page')
    expect(resolveDestination(['usuarios', 'sesiones'], 'DOC').kind).toBe('forbidden')
    expect(resolveDestination(['configuracion', 'soporte'], 'ADM').kind).toBe('page')
    expect(resolveDestination(['configuracion', 'metodos-de-acceso'], 'ADM').kind).toBe('unknown')
    expect(resolveDestination(['usuarios', 'soporte'], 'ADM').kind).toBe('unknown')
    expect(resolveDestination(['modulos'], 'ADM').kind).toBe('page')
    expect(resolveDestination(['auditoria', 'alertas'], 'ADM').kind).toBe('page')
    expect(resolveDestination(['integraciones'], 'ADM').kind).toBe('forbidden')
    expect(resolveDestination(['no-existe'], 'ADM').kind).toBe('unknown')
    expect(resolveDestination(['usuarios', 'crear-cuenta'], 'ADM').kind).toBe('unknown')
  })

  it('gives every role its own account', () => {
    expect(resolveDestination(['perfil', 'correo'], 'EST').kind).toBe('page')
  })
})
