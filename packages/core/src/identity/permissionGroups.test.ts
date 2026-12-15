import { describe, expect, it } from 'vitest'
import { createIdentityDemo } from './demo'
import { PERMISSIONS } from './permissionCatalogue'
import {
  ceilingOf,
  customRoleCatalogue,
  groupCatalogue,
  levelOf,
  permissionLabel,
  permissionsOfRole,
  scopeText,
  scopesOf,
  withLevel,
} from './permissionGroups'
import { RESOURCE_LABELS, SERVICE_LABELS } from './permissionTexts'

const group = (codes: string[], id: string) => groupCatalogue(codes).groups.flatMap((g) => g.resources).find((r) => r.id === id)!

describe('the catalogue v2 as the editor shows it', () => {
  it('has the 140 permissions and keeps sensitive data out of custom roles', () => {
    expect(PERMISSIONS).toHaveLength(140)
    const custom = customRoleCatalogue()
    expect(custom).toHaveLength(135)
    expect(custom).not.toContain('peo.person-sensitive.read')
    expect(custom.filter((code) => code.startsWith('wel.case.'))).toEqual([])
  })

  it('has a Spanish text for every service and resource', () => {
    const { groups, others } = groupCatalogue(PERMISSIONS.map((permission) => permission.code))
    expect(others).toEqual([])
    for (const service of groups) {
      expect(SERVICE_LABELS).toHaveProperty(service.id)
      for (const resource of service.resources) expect(RESOURCE_LABELS).toHaveProperty(resource.id)
    }
    expect(groups).toHaveLength(Object.keys(SERVICE_LABELS).length)
  })

  it('groups by service and resource, with one code per action, ordered by the text', () => {
    const { groups } = groupCatalogue(['idn.role.read', 'idn.role.create', 'att.attendance.read', 'att.config.update'])
    expect(groups.map((g) => g.label)).toEqual(['Asistencia', 'Identidad y acceso'])
    expect(groups[0]!.resources.map((r) => r.label)).toEqual(['Asistencia', 'Umbrales y horarios de asistencia'])
    expect(group(['idn.role.read', 'idn.role.create'], 'idn.role').codes).toEqual({
      read: 'idn.role.read',
      create: 'idn.role.create',
    })
  })

  it('keeps apart the codes that it cannot place, as the ones of catalogue v1', () => {
    const { groups, others } = groupCatalogue(['idn.role.manage', 'weird', 'a.b.read.extra', 'zzz.thing.read'])
    expect(others).toEqual(['a.b.read.extra', 'idn.role.manage', 'weird'])
    expect(groups.map((g) => g.label)).toEqual(['zzz'])
    expect(groups[0]!.resources[0]!.label).toBe('thing')
  })

  it('writes one permission, or the code if it does not know it', () => {
    expect(permissionLabel('idn.account.create')).toBe('Crear: cuentas')
    expect(permissionLabel('idn.role.manage')).toBe('idn.role.manage')
    expect(permissionLabel('nothing')).toBe('nothing')
  })
})

describe('levels, as in the role editor of Odoo', () => {
  const codes = ['grd.grade.read', 'grd.grade.create', 'grd.grade.update', 'grd.grade.delete', 'grd.grade.approve']
  const row = group(codes, 'grd.grade')

  it('names what is ticked', () => {
    expect(levelOf(row, new Set())).toBe('none')
    expect(levelOf(row, new Set(['grd.grade.read']))).toBe('reader')
    expect(levelOf(row, new Set(codes.slice(0, 3)))).toBe('operator')
    expect(levelOf(row, new Set(codes.slice(0, 4)))).toBe('manager')
    expect(levelOf(row, new Set(['grd.grade.create']))).toBe('custom')
  })

  it('ignores approving, which is ticked on its own', () => {
    expect(levelOf(row, new Set(['grd.grade.read', 'grd.grade.approve']))).toBe('reader')
    expect(levelOf(row, new Set(['grd.grade.approve']))).toBe('none')
  })

  it('ticks and clears the actions of the level and leaves the rest as it was', () => {
    const start = new Set(['grd.grade.delete', 'grd.grade.approve', 'att.attendance.read'])
    expect([...withLevel(row, start, 'operator')].sort()).toEqual(
      ['att.attendance.read', 'grd.grade.approve', 'grd.grade.create', 'grd.grade.read', 'grd.grade.update'].sort(),
    )
    expect([...withLevel(row, start, 'none')].sort()).toEqual(['att.attendance.read', 'grd.grade.approve'])
    expect(withLevel(row, start, 'custom')).toEqual(start)
    expect(start.has('grd.grade.delete')).toBe(true)
  })

  it('treats a resource without delete as a manager when it is an operator', () => {
    const partial = group(['att.config.read', 'att.config.create', 'att.config.update'], 'att.config')
    expect(levelOf(partial, new Set(['att.config.read', 'att.config.create', 'att.config.update']))).toBe('operator')
  })
})

describe('what the base roles have', () => {
  it('gives the ceiling and the scopes in words', () => {
    expect(ceilingOf('aud.log.read')).toEqual(['i', 'h', 'p'])
    expect(ceilingOf('nothing')).toEqual([])
    expect(scopesOf('DOC', 'grd.grade.read')).toEqual(['c', 't'])
    expect(scopesOf('FIN', 'grd.grade.read')).toEqual([])
    expect(scopeText(['p', 'i'])).toBe('Toda la institución, Lo propio')
  })

  it('lists the permissions of a role and none for an unknown one', () => {
    expect(permissionsOfRole('ADM').length).toBe(77)
    expect(permissionsOfRole('DEC')).toContain('peo.person-sensitive.read')
    expect(permissionsOfRole('NOBODY')).toEqual([])
  })
})

describe('the demo of identity-service', () => {
  const send = createIdentityDemo()

  it('offers the catalogue of custom roles and two roles to start with', () => {
    expect(send('GET', '/v1/permissions')!.body).toEqual({ permissions: customRoleCatalogue() })
    const { roles } = send('GET', '/v1/roles')!.body as { roles: { name: string; token: string }[] }
    expect(roles.map((role) => role.name)).toEqual(['Apoyo de secretaría', 'Consulta de reportes'])
    expect(roles[0]!.token).toMatch(/^CUSTOM:[0-9a-f-]{36}$/)
  })

  it('creates a role and then rejects the same name, an unknown code and an incomplete body', () => {
    expect(send('POST', '/v1/roles', { name: ' Tutoría ', permissions: ['att.attendance.read'] })).toMatchObject({
      status: 201,
      body: { name: 'Tutoría', permissions: ['att.attendance.read'] },
    })
    expect(send('POST', '/v1/roles', { name: 'tutoría', permissions: ['att.attendance.read'] })!.status).toBe(409)
    expect(send('POST', '/v1/roles', { name: 'Otro', permissions: ['peo.person-sensitive.read'] })).toEqual({
      status: 422,
      body: { unknownPermissions: ['peo.person-sensitive.read'] },
    })
    expect(send('POST', '/v1/roles', { name: '', permissions: ['att.attendance.read'] })!.status).toBe(400)
    expect(send('POST', '/v1/roles', { name: 'Vacío', permissions: [] })!.status).toBe(400)
    expect(send('POST', '/v1/roles', undefined)!.status).toBe(400)
  })

  it('does not answer the routes of other services', () => {
    expect(send('GET', '/v1/audit-records')).toBeNull()
  })
})
