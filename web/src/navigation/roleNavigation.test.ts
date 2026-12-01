import { describe, expect, it } from 'vitest'
import { BASE_ROLES_FOR_TESTS } from './testRoles'
import { buildNavigation, ROLE_NAVIGATION } from './roleNavigation'
import { SECTIONS } from './catalog'

const labels = (role: Parameters<typeof buildNavigation>[0], modules: string[] = []) =>
  buildNavigation(role, modules).sections.map((section) => section.label)

describe('buildNavigation', () => {
  it('shows each role its own sections', () => {
    expect(labels('DOC')).toEqual(['Inicio', 'Mis aulas', 'Asistencia', 'Calificaciones', 'Ayuda'])
    expect(labels('REP')).toEqual(['Inicio', 'Familia', 'Libreta', 'Asistencia', 'Ayuda'])
  })

  it('hides the sections of an optional module that is not active', () => {
    expect(labels('ADM')).not.toContain('Cobros')
    expect(labels('ADM', ['MOD-09'])).toContain('Cobros')
    expect(labels('FIN')).toEqual(['Inicio', 'Ayuda'])
    expect(labels('CTE')).toEqual(['Inicio', 'Ayuda'])
    expect(labels('CTE', ['MOD-15'])).toContain('Proyectos de área')
  })

  it('keeps the sections of modules that cannot be turned off', () => {
    expect(labels('DOC')).toContain('Calificaciones')
  })

  it('gives a custom role only the common sections', () => {
    expect(labels('CUSTOM:3f2b8c1e-5a4d-4e7b-9c0a-1b2c3d4e5f60')).toEqual(['Inicio', 'Ayuda'])
  })

  it('puts the help in the same place for every role', () => {
    for (const role of BASE_ROLES_FOR_TESTS) {
      expect(labels(role, ['MOD-02', 'MOD-05', 'MOD-06', 'MOD-08', 'MOD-09', 'MOD-15']).at(-1)).toBe('Ayuda')
    }
  })

  it('uses four destinations in the bottom bar and the rest under "Más"', () => {
    const navigation = buildNavigation('DOC', [])
    expect(navigation.mobile.map((s) => s.label)).toEqual(['Mis aulas', 'Asistencia', 'Calificaciones'])
    expect(navigation.more.map((s) => s.label)).toEqual(['Inicio', 'Ayuda'])

    const rep = buildNavigation('REP', ['MOD-05'])
    expect(rep.mobile).toHaveLength(4)
  })
})

describe('catalogue', () => {
  it('has unique ids and paths', () => {
    expect(new Set(SECTIONS.map((s) => s.id)).size).toBe(SECTIONS.length)
    expect(new Set(SECTIONS.map((s) => s.path)).size).toBe(SECTIONS.length)
  })

  it('does not use a path that the shell reserves', () => {
    const reserved = ['perfil', 'callback', 'sesion-cerrada']
    expect(SECTIONS.filter((s) => reserved.includes(s.path))).toEqual([])
  })

  it('only references sections that exist', () => {
    const ids = new Set<string>(SECTIONS.map((s) => s.id))
    const used = Object.values(ROLE_NAVIGATION).flatMap((r) => [...r.sections, ...(r.mobile ?? [])])
    expect(used.filter((id) => !ids.has(id))).toEqual([])
  })
})
