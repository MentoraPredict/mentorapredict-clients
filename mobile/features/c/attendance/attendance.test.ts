import {
  daysAgoInputValue,
  formatDateOnly,
  formatServerDate,
  formatServerDateTime,
  inputDateValue,
  isDateInput,
  isDateRangeValid,
  STATE_LABELS,
  todayInputValue,
} from './format'
import { activeStudents, savedStates, studentName } from './roster'
import { countStates } from './summary'
import { studentFailureTexts, teacherFailureTexts } from './copy'
import type { MiembroAula, RegistroAsistencia } from '@mentorapredict/core/classroom/api'

const member = (usuarioId: string, nombreVisible: string | null, estado: MiembroAula['estado'] = 'ACTIVO', rol: MiembroAula['rol'] = 'ESTUDIANTE'): MiembroAula => ({
  aulaId: '11111111-1111-4111-8111-111111111111',
  usuarioId,
  rol,
  estado,
  nombreVisible,
  unidoEn: '2026-04-02T12:00:00Z',
})

describe('attendance format and validation', () => {
  it('uses AAAA-MM-DD dates and rejects impossible or backwards ranges', () => {
    const now = new Date(2026, 11, 23, 12)
    expect(inputDateValue(now)).toBe('2026-12-23')
    expect(todayInputValue(now)).toBe('2026-12-23')
    expect(daysAgoInputValue(30, now)).toBe('2026-11-23')
    expect(isDateInput('2026-12-23')).toBe(true)
    expect(isDateInput('2026-02-30')).toBe(false)
    expect(isDateInput('23-12-2026')).toBe(false)
    expect(isDateRangeValid('2026-12-01', '2026-12-23')).toBe(true)
    expect(isDateRangeValid('2026-12-23', '2026-12-23')).toBe(true)
    expect(isDateRangeValid('2026-12-24', '2026-12-23')).toBe(false)
    expect(isDateRangeValid('2026-02-30', '2026-03-01')).toBe(false)
  })

  it('keeps an unreadable value as it came', () => {
    expect(formatDateOnly('no-es-fecha')).toBe('no-es-fecha')
    expect(formatServerDate('no-es-fecha')).toBe('no-es-fecha')
    expect(formatServerDateTime('no-es-fecha')).toBe('no-es-fecha')
    expect(formatDateOnly('2026-12-23')).toContain('2026')
    expect(formatServerDate('2026-12-23T13:00:00Z')).toContain('2026')
    // 13:00 UTC is 08:00 in America/Guayaquil.
    expect(formatServerDateTime('2026-12-23T13:00:00Z')).toMatch(/8:00/)
  })

  it('names every state', () => {
    expect(STATE_LABELS).toEqual({
      PRESENTE: 'Presente',
      ATRASO: 'Atraso',
      FALTA_JUSTIFICADA: 'Falta justificada',
      FALTA_INJUSTIFICADA: 'Falta injustificada',
      PERMISO: 'Permiso',
    })
  })
})

describe('attendance summary and roster', () => {
  it('counts only the states it receives', () => {
    expect(countStates([])).toEqual({
      total: 0,
      presentes: 0,
      atrasos: 0,
      faltasJustificadas: 0,
      faltasInjustificadas: 0,
      permisos: 0,
    })
    expect(countStates(['PRESENTE', 'PRESENTE', 'ATRASO', 'FALTA_JUSTIFICADA', 'FALTA_INJUSTIFICADA', 'PERMISO'])).toEqual({
      total: 6,
      presentes: 2,
      atrasos: 1,
      faltasJustificadas: 1,
      faltasInjustificadas: 1,
      permisos: 1,
    })
  })

  it('lists active students by name and ignores the rest', () => {
    const members = [
      member('1', 'Zoe'),
      member('2', null),
      member('3', 'Ana'),
      member('4', 'Retirada', 'RETIRADO'),
      member('5', 'Docente', 'ACTIVO', 'DOCENTE'),
    ]
    const students = activeStudents(members)
    expect(students.map(studentName)).toEqual(['Ana', 'Estudiante sin nombre visible', 'Zoe'])
    expect(studentName(member('6', '   '))).toBe('Estudiante sin nombre visible')
  })

  it('keeps the saved state of every student', () => {
    const record = (estudianteId: string, estado: RegistroAsistencia['estado']): RegistroAsistencia => ({
      id: `${estudianteId}-${estado}`,
      sesionId: '99999999-9999-4999-8999-000000000001',
      estudianteId,
      estado,
      registradaEn: '2026-12-23T13:00:00Z',
      version: 0,
    })
    expect(savedStates([record('1', 'ATRASO'), record('2', 'PRESENTE'), record('1', 'PRESENTE')])).toEqual({
      1: 'PRESENTE',
      2: 'PRESENTE',
    })
  })
})

describe('attendance failure wording', () => {
  it('explains each read failure for students and teachers', () => {
    expect(studentFailureTexts('invalid').title).toBe('Revise el período')
    expect(studentFailureTexts('forbidden').title).toBe('No puede consultar esta asistencia')
    expect(studentFailureTexts('unavailable').title).toBe('No se pudo cargar su asistencia')
    expect(studentFailureTexts('unauthenticated').title).toBe('Su sesión venció')
    expect(studentFailureTexts('unexpected').title).toBe('No se pudo cargar su asistencia')

    expect(teacherFailureTexts('forbidden').title).toBe('No puede consultar esta asistencia')
    expect(teacherFailureTexts('not-found').title).toBe('El aula ya no está disponible')
    expect(teacherFailureTexts('invalid').title).toBe('Revise la fecha')
    expect(teacherFailureTexts('unavailable').title).toBe('No se pudo cargar la asistencia')
    expect(teacherFailureTexts('unauthenticated').title).toBe('Su sesión venció')
    expect(teacherFailureTexts('unexpected').title).toBe('No se pudo cargar la asistencia')
  })
})
