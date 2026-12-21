import { describe, expect, it } from 'vitest'
import { joinName, splitName } from './names'

describe('names', () => {
  it('joins the parts that exist, without extra spaces', () => {
    expect(joinName({ firstName: 'María', secondName: ' Fernanda ', surname: 'López' })).toBe('María Fernanda López')
    expect(joinName({ firstName: 'María', surname: 'López' })).toBe('María López')
  })

  it('splits a full name into the first word and the rest', () => {
    expect(splitName('María López')).toEqual({ firstName: 'María', surname: 'López' })
    expect(splitName('  Juan  Pérez Mora ')).toEqual({ firstName: 'Juan', surname: 'Pérez Mora' })
    expect(splitName('Madonna')).toEqual({ firstName: 'Madonna', surname: '' })
    expect(splitName('')).toEqual({ firstName: '', surname: '' })
  })
})
