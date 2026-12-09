import { describe, expect, it } from 'vitest'
import { appPath } from './basePath'

describe('appPath', () => {
  it('leaves the path alone at the root of a site', () => {
    expect(appPath('/callback', '')).toBe('/callback')
  })

  it('removes the path the web is published under', () => {
    expect(appPath('/qa/web/callback', '/qa/web')).toBe('/callback')
    expect(appPath('/qa/web', '/qa/web')).toBe('/')
    expect(appPath('/qa/web/', '/qa/web')).toBe('/')
  })

  it('does not cut a path that only starts with the same letters', () => {
    expect(appPath('/qa/website', '/qa/web')).toBe('/qa/website')
  })
})
