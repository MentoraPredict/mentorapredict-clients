import { describe, expect, it } from 'vitest'
import { withoutTrailing, withoutTrailingSlashes } from './text'

describe('withoutTrailing', () => {
  it('cuts only the copies at the end', () => {
    expect(withoutTrailingSlashes('https://a.test/b///')).toBe('https://a.test/b')
    expect(withoutTrailingSlashes('/')).toBe('')
    expect(withoutTrailing('a=b==', '=')).toBe('a=b')
  })
})
