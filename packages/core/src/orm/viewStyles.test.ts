import { describe, expect, it } from 'vitest'
import { NO_STYLE, STYLE_TOKENS, partsOf, styleOf, unknownStyles } from './viewStyles'

describe('the styles of a view', () => {
  it('reads the names of a class into parts, and writes the parts back in a fixed order', () => {
    expect(partsOf('danger bold')).toEqual({ ...NO_STYLE, bold: true, color: 'danger' })
    expect(partsOf('mono large italic')).toEqual({ ...NO_STYLE, mono: true, italic: true, size: 'large' })
    expect(styleOf(partsOf('danger bold'))).toBe('bold danger')
    expect(styleOf(partsOf('large   mono italic success'))).toBe('italic mono large success')
  })

  it('gives no style when there is nothing to write', () => {
    expect(partsOf(undefined)).toEqual(NO_STYLE)
    expect(styleOf(NO_STYLE)).toBeUndefined()
  })

  it('tells the names that are not styles', () => {
    expect(unknownStyles('bold rojo  grande')).toEqual(['rojo', 'grande'])
    expect(unknownStyles(undefined)).toEqual([])
    expect(STYLE_TOKENS).toEqual(expect.arrayContaining(['bold', 'small', 'danger']))
  })
})
