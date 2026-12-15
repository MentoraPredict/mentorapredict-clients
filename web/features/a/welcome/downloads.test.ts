import { describe, expect, it } from 'vitest'
import { appsFrom, safeAddress, SIMULATED_SETTINGS } from './downloads'

const app = (id: string, settings = {}) => appsFrom(settings).find((candidate) => candidate.id === id)!

describe('downloads', () => {
  it('has the applications of Android, Windows and the web, and none for iPhone, macOS or Linux', () => {
    expect(appsFrom({}).map((candidate) => candidate.id)).toEqual(['android', 'desktop', 'web'])
    expect(app('desktop').requirement).toBe('Windows 10 o superior')
  })

  it('offers no download while no address is configured', () => {
    const downloads = appsFrom({}).filter((candidate) => candidate.id !== 'web')
    expect(downloads.filter((candidate) => candidate.action)).toEqual([])
    expect(downloads.every((candidate) => candidate.status === 'unpublished')).toBe(true)
  })

  it('always offers the web, which leads to the sign-in and needs no address', () => {
    for (const settings of [{}, SIMULATED_SETTINGS]) {
      const web = app('web', settings)
      expect(web.status).toBe('available')
      expect(web.action).toEqual({ label: 'Iniciar sesión', href: '/login' })
      expect(web.details).toEqual([])
    }
  })

  it('describes the three applications in the same way, as they work the same', () => {
    expect(new Set(appsFrom({}).map((candidate) => candidate.note)).size).toBe(1)
  })

  it('offers the APK with its version and checksum', () => {
    const android = app('android', {
      VITE_ANDROID_APK_URL: 'https://example.org/app.apk',
      VITE_ANDROID_VERSION: '0.1.0',
      VITE_ANDROID_SHA256: 'abc123',
    })
    expect(android.status).toBe('available')
    expect(android.action?.href).toBe('https://example.org/app.apk')
    expect(android.details).toEqual([
      ['Versión', '0.1.0'],
      ['SHA-256', 'abc123'],
    ])
  })

  it('offers the installer of the desktop application with its own version and checksum', () => {
    const desktop = app('desktop', {
      VITE_DESKTOP_URL: 'https://example.org/setup.exe',
      VITE_DESKTOP_VERSION: '1.2.0',
      VITE_DESKTOP_SHA256: 'def456',
      VITE_ANDROID_VERSION: '9.9.9',
    })
    expect(desktop.action).toEqual({ label: 'Descargar el instalador', href: 'https://example.org/setup.exe' })
    expect(desktop.details).toEqual([
      ['Versión', '1.2.0'],
      ['SHA-256', 'def456'],
    ])
  })

  it('does not show the data of a file that cannot be downloaded', () => {
    expect(app('android', { VITE_ANDROID_VERSION: '0.1.0' }).details).toEqual([])
    expect(app('desktop', { VITE_DESKTOP_SHA256: 'abc' }).details).toEqual([])
  })

  it('accepts only secure addresses', () => {
    expect(safeAddress('http://example.org/app.apk')).toBeUndefined()
    expect(safeAddress('javascript:alert(1)')).toBeUndefined()
    expect(safeAddress('no es una dirección')).toBeUndefined()
    expect(safeAddress('http://localhost:5173')).toBe('http://localhost:5173')
  })

  it('has a simulation in which every application can be downloaded', () => {
    expect(appsFrom(SIMULATED_SETTINGS).every((candidate) => candidate.action && candidate.status === 'available')).toBe(true)
  })
})
