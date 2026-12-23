import { formatDate, formatDateTime, memberName } from './format'
import { classroomIdFrom, isSchoolYear, isUuid } from './validation'

describe('classroom validation', () => {
  const ID = '11111111-1111-4111-8111-111111111111'

  it('recognises a UUID on its own or inside a shared link', () => {
    expect(isUuid(ID)).toBe(true)
    expect(isUuid(` ${ID} `)).toBe(true)
    expect(isUuid('no-es-uuid')).toBe(false)
    expect(classroomIdFrom(ID)).toBe(ID)
    expect(classroomIdFrom(`  https://escuela.example/aulas/${ID}?origen=docente  `)).toBe(ID)
    expect(classroomIdFrom('')).toBeNull()
    expect(classroomIdFrom('https://escuela.example/aulas')).toBeNull()
  })

  it('accepts the school years of the service', () => {
    expect(isSchoolYear('2000')).toBe(true)
    expect(isSchoolYear('2026')).toBe(true)
    expect(isSchoolYear('2100')).toBe(true)
    expect(isSchoolYear('1999')).toBe(false)
    expect(isSchoolYear('2101')).toBe(false)
    expect(isSchoolYear('2026.5')).toBe(false)
    expect(isSchoolYear('')).toBe(false)
  })
})

describe('classroom format', () => {
  it('writes dates in words and keeps an unreadable value', () => {
    expect(formatDate('2026-04-15T12:00:00Z')).toContain('2026')
    expect(formatDateTime('2026-04-15T12:00:00Z')).toContain('2026')
    expect(formatDate('no-es-fecha')).toBe('no-es-fecha')
    expect(formatDateTime('no-es-fecha')).toBe('no-es-fecha')
  })

  it('never leaves a member without a name', () => {
    expect(memberName('María López')).toBe('María López')
    expect(memberName('  Ana Torres  ')).toBe('Ana Torres')
    expect(memberName(null)).toBe('Sin nombre visible')
    expect(memberName('   ')).toBe('Sin nombre visible')
    expect(memberName(undefined)).toBe('Sin nombre visible')
  })
})
