import { describe, expect, it } from 'vitest'
import { MAX_BYTES, readPhoto } from './photo'

const file = (type: string, content = 'x') => new File([content], 'foto', { type })

describe('the photo that a person chooses', () => {
  it('becomes an image the form can keep', async () => {
    const result = await readPhoto(file('image/png'))
    expect(result).toEqual({ ok: true, picture: 'data:image/png;base64,eA==' })
  })

  it('must be a PNG, a JPG or a WebP', async () => {
    expect(await readPhoto(file('image/svg+xml'))).toEqual({ ok: false, failure: 'type' })
    expect(await readPhoto(file('application/pdf'))).toEqual({ ok: false, failure: 'type' })
    expect(await readPhoto(file(''))).toEqual({ ok: false, failure: 'type' })
  })

  it('must not be too big', async () => {
    const big = file('image/jpeg')
    Object.defineProperty(big, 'size', { value: MAX_BYTES + 1 })
    expect(await readPhoto(big)).toEqual({ ok: false, failure: 'size' })
  })

  it('is refused when, as it is, it is too long for the service and the browser cannot scale it', async () => {
    expect(await readPhoto(file('image/jpeg', 'x'.repeat(200_000)))).toEqual({ ok: false, failure: 'size' })
  })
})
