import { describe, expect, it, vi } from 'vitest'
import { MAX_BYTES } from '../identity/imageFile'
import { readLogo } from './logo'

const file = (type: string, content = 'x') => new File([content], 'logo', { type })

describe('the logo that a person chooses', () => {
  it('becomes an image the form can keep', async () => {
    expect(await readLogo(file('image/png'))).toEqual({ ok: true, logo: 'data:image/png;base64,eA==' })
  })

  it('must be a PNG, a JPG or a WebP', async () => {
    expect(await readLogo(file('image/svg+xml'))).toEqual({ ok: false, failure: 'type' })
    expect(await readLogo(file(''))).toEqual({ ok: false, failure: 'type' })
  })

  it('says that it could not be read when the browser fails to read it', async () => {
    const read = vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function (this: FileReader) {
      this.onerror?.(new ProgressEvent('error') as ProgressEvent<FileReader>)
    })
    expect(await readLogo(file('image/png'))).toEqual({ ok: false, failure: 'read' })
    read.mockRestore()
  })

  it('must not be too big', async () => {
    const big = file('image/png')
    Object.defineProperty(big, 'size', { value: MAX_BYTES + 1 })
    expect(await readLogo(big)).toEqual({ ok: false, failure: 'size' })
    expect(await readLogo(file('image/png', 'x'.repeat(200_000)))).toEqual({ ok: false, failure: 'size' })
  })
})
