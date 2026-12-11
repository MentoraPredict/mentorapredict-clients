import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import type { TokenStore } from './api'

/** The part of `safeStorage` of Electron that is used: on Windows it encrypts with the account. */
export interface Vault {
  isEncryptionAvailable(): boolean
  encryptString(text: string): Buffer
  decryptString(data: Buffer): string
}

/** Without encryption the token lives only in memory: it is never written readable. */
export function createTokenStore(file: string, vault: Vault): TokenStore {
  let token: string | null | undefined

  function stored(): string | null {
    try {
      return vault.isEncryptionAvailable() ? vault.decryptString(readFileSync(file)) : null
    } catch {
      return null
    }
  }

  return {
    read: () => (token === undefined ? (token = stored()) : token),
    write(next) {
      token = next
      if (vault.isEncryptionAvailable()) writeFileSync(file, vault.encryptString(next), { mode: 0o600 })
    },
    clear() {
      token = null
      rmSync(file, { force: true })
    },
  }
}
