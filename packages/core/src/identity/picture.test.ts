import { describe, expect, it } from 'vitest'
import { isPictureSource, MAX_PICTURE_LENGTH } from './picture'

describe('the source of a photo', () => {
  it('accepts an https address and a small image sent as data', () => {
    expect(isPictureSource('https://fotos.example/maria.png')).toBe(true)
    expect(isPictureSource('data:image/jpeg;base64,/9j/4AAQSkZJRg==')).toBe(true)
    expect(isPictureSource('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
  })

  it('rejects what is not an image the page can show safely', () => {
    expect(isPictureSource('http://fotos.example/maria.png')).toBe(false)
    expect(isPictureSource('https://')).toBe(false)
    expect(isPictureSource('javascript:alert(1)')).toBe(false)
    expect(isPictureSource('data:text/html;base64,PGgxPg==')).toBe(false)
    expect(isPictureSource('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false)
    expect(isPictureSource('')).toBe(false)
  })

  it('rejects an image that is too long', () => {
    expect(isPictureSource(`data:image/jpeg;base64,${'A'.repeat(MAX_PICTURE_LENGTH)}`)).toBe(false)
  })
})
