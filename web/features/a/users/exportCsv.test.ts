import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadCsv, toCsv } from './exportCsv'

describe('toCsv', () => {
  it('joins the cells with commas and the rows with line breaks', () => {
    expect(toCsv([['Nombre', 'Usuario'], ['María López', 'mlopez']])).toBe('Nombre,Usuario\r\nMaría López,mlopez')
  })

  it('quotes what has a comma, a quote or a line break, and doubles the quotes', () => {
    expect(toCsv([['Docente, Tutor', 'dijo "hola"', 'a\nb', 'simple']])).toBe('"Docente, Tutor","dijo ""hola""","a\nb",simple')
  })

  it('gives nothing for no rows', () => {
    expect(toCsv([])).toBe('')
  })
})

describe('downloadCsv', () => {
  afterEach(() => vi.restoreAllMocks())

  it('downloads a file with the name given and cleans up after itself', async () => {
    const create = vi.fn(() => 'blob:fake')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

    downloadCsv('usuarios.csv', [['a', 'b']])

    expect(create).toHaveBeenCalledTimes(1)
    const blob = (create.mock.calls[0] as unknown as [Blob])[0]
    // `text()` drops the mark at the start, so it is seen in the size: three bytes of mark and three of text.
    expect(blob.size).toBe(6)
    expect(await blob.text()).toBe('a,b')
    expect(click).toHaveBeenCalledTimes(1)
    expect(revoke).toHaveBeenCalledWith('blob:fake')
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
