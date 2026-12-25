import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTokenStore, type Vault } from '../src/tokenStore'
import { serveWeb } from '../src/webFiles'

let folder: string

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'mentora-desktop-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

describe('files of the web', () => {
  beforeEach(() => {
    mkdirSync(join(folder, 'web', 'assets'), { recursive: true })
    writeFileSync(join(folder, 'web', 'index.html'), '<html></html>')
    writeFileSync(join(folder, 'web', 'assets', 'app.js'), 'export {}')
    writeFileSync(join(folder, 'web', 'manifest.webmanifest'), '{}')
    writeFileSync(join(folder, 'secret.txt'), 'outside')
  })
  const serve = (path: string) => serveWeb(join(folder, 'web'), path)

  it('serves a file with its type and a policy, and index.html for the screens', async () => {
    const script = await serve('/assets/app.js')
    expect(script.headers.get('content-type')).toBe('text/javascript; charset=utf-8')
    expect(script.headers.get('content-security-policy')).toContain("script-src 'self'")
    const manifest = await serve('/manifest.webmanifest')
    expect(manifest.headers.get('content-type')).toBe('application/manifest+json; charset=utf-8')
    expect(await (await serve('/perfil')).text()).toBe('<html></html>')
    expect(await (await serve('/')).text()).toBe('<html></html>')
  })

  it('answers nothing outside its folder', async () => {
    for (const path of ['/../secret.txt', '/%2e%2e%2fsecret.txt', '/..%5csecret.txt', '/%E0%A4%A', '/missing.js']) {
      expect((await serve(path)).status, path).toBe(404)
    }
  })
})

describe('refresh token on disk', () => {
  // Stands for the encryption of Windows.
  const vault = (available = true): Vault => ({
    isEncryptionAvailable: () => available,
    encryptString: (text) => Buffer.from(Buffer.from(text).map((byte) => byte ^ 0x5a)),
    decryptString: (data) => Buffer.from(data.map((byte) => byte ^ 0x5a)).toString(),
  })
  const file = () => join(folder, 'session.bin')

  it('writes it encrypted, reads it after a restart and removes it', () => {
    createTokenStore(file(), vault()).write('refresh-1')
    expect(readFileSync(file(), 'utf8')).not.toContain('refresh-1')

    const restarted = createTokenStore(file(), vault())
    expect(restarted.read()).toBe('refresh-1')
    restarted.clear()
    expect(createTokenStore(file(), vault()).read()).toBeNull()
  })

  it('keeps it only in memory when it cannot be encrypted', () => {
    const store = createTokenStore(file(), vault(false))
    store.write('refresh-1')

    expect(store.read()).toBe('refresh-1')
    expect(createTokenStore(file(), vault(false)).read()).toBeNull()
  })
})
