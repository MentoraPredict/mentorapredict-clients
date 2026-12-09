import { describe, expect, it } from 'vitest'
import { callbackPage, findLink, providerUrl } from '../src/signIn'

describe('sign-in through the browser of the computer', () => {
  it('opens only the start of a redirect sign-in', () => {
    expect(providerUrl('https://api.example.test', '/api/v1/redirect-sign-ins?methodId=1')).toBe(
      'https://api.example.test/v1/redirect-sign-ins?methodId=1',
    )
    for (const url of ['https://other.site', '/api/v1/users', '/api/v1/redirect-sign-ins/../users', 42]) {
      expect(providerUrl('https://api.example.test', url)).toBeNull()
    }
  })

  it('takes only the code or the error of the link that comes back', () => {
    expect(callbackPage('mentorapredict://callback?code=abc&returnTo=//other')).toBe('app://localhost/callback?code=abc')
    expect(callbackPage('mentorapredict://callback/?error=access_denied')).toBe(
      'app://localhost/callback?error=access_denied',
    )
    for (const link of ['mentorapredict://other?code=a', 'https://callback?code=a', 'not a link']) {
      expect(callbackPage(link)).toBeNull()
    }
  })

  it('finds the link among the arguments Windows starts the application with', () => {
    expect(findLink(['MentoraPredict.exe', '--flag', 'mentorapredict://callback?code=a'])).toBe(
      'mentorapredict://callback?code=a',
    )
    expect(findLink(['MentoraPredict.exe'])).toBeUndefined()
  })
})
