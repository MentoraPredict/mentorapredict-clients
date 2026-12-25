import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerServiceWorker, serviceWorkerScope, serviceWorkerUrl } from './register'

const original = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker')

function withServiceWorker(serviceWorker: { register: ReturnType<typeof vi.fn> } | undefined) {
  if (serviceWorker) Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker })
  else Reflect.deleteProperty(navigator, 'serviceWorker')
}

describe('service worker registration', () => {
  afterEach(() => {
    if (original) Object.defineProperty(navigator, 'serviceWorker', original)
    else Reflect.deleteProperty(navigator, 'serviceWorker')
    delete window.mentoraDesktop
    vi.unstubAllEnvs()
  })

  it('uses the base path of the build for the worker and its scope', () => {
    expect(serviceWorkerUrl()).toBe('/sw.js')
    expect(serviceWorkerScope()).toBe('/')
    expect(serviceWorkerUrl('/qa')).toBe('/qa/sw.js')
    expect(serviceWorkerScope('/qa')).toBe('/qa/')
  })

  it('registers the worker in a production build', () => {
    vi.stubEnv('PROD', true)
    const register = vi.fn(() => Promise.resolve({}))
    withServiceWorker({ register })

    registerServiceWorker()

    expect(register).toHaveBeenCalledWith('/sw.js', { scope: '/' })
  })

  it('does not register it while developing', () => {
    const register = vi.fn(() => Promise.resolve({}))
    withServiceWorker({ register })

    registerServiceWorker()

    expect(register).not.toHaveBeenCalled()
  })

  it('does not register it inside the desktop application', () => {
    vi.stubEnv('PROD', true)
    window.mentoraDesktop = { returnUri: 'mentorapredict://callback', openSignIn: vi.fn() }
    const register = vi.fn(() => Promise.resolve({}))
    withServiceWorker({ register })

    registerServiceWorker()

    expect(register).not.toHaveBeenCalled()
  })

  it('does nothing in a browser without service workers and tolerates a rejected registration', async () => {
    vi.stubEnv('PROD', true)
    withServiceWorker(undefined)
    expect(() => registerServiceWorker()).not.toThrow()

    const register = vi.fn(() => Promise.reject(new Error('blocked')))
    withServiceWorker({ register })
    expect(() => registerServiceWorker()).not.toThrow()
    await Promise.resolve()
  })
})
