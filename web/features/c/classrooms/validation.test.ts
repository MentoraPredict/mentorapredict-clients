import { describe, expect, it } from 'vitest'
import { classroomIdFrom } from './validation'

const AULA_ID = '11111111-1111-4111-8111-111111111111'

describe('classroom identifier from a shared link', () => {
  it('keeps the identifier written on its own', () => {
    expect(classroomIdFrom(`  ${AULA_ID}  `)).toBe(AULA_ID)
  })

  it('takes the identifier out of the link the teacher shared', () => {
    expect(classroomIdFrom(`https://mentora.example/aulas/${AULA_ID}?tab=anuncios`)).toBe(AULA_ID)
  })

  it('rejects text without an identifier', () => {
    expect(classroomIdFrom('123')).toBeNull()
    expect(classroomIdFrom('  ')).toBeNull()
  })
})
