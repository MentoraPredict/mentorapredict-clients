import { describe, expect, it, vi } from 'vitest'
import type { ApiClient } from './api'
import { actionText, addNote, fieldText, hasValues, readHistory } from './history'

describe('history of a record', () => {
  it('reads and adds notes at the address of the record', async () => {
    const send = vi.fn()
    const api = { send } as unknown as ApiClient
    await readHistory(api, '/v1/users/1/history')
    await addNote(api, '/v1/users/1/history', 'Revisado')
    expect(send.mock.calls).toEqual([
      ['GET', '/v1/users/1/history'],
      ['POST', '/v1/users/1/history', { note: 'Revisado' }],
    ])
  })

  it('names actions and fields, and never shows a secret', () => {
    expect(actionText('KEYCLOAK_RESTORED')).toBe('Volvió a la configuración original')
    expect(actionText('OTHER')).toBe('OTHER')
    expect(fieldText('baseUrl')).toBe('Dirección interna')
    expect(fieldText('other')).toBe('other')
    expect(hasValues({ field: 'realm', after: 'mentora' })).toBe(true)
    expect(hasValues({ field: 'secret', before: 'a', after: 'b' })).toBe(false)
    expect(hasValues({ field: 'realm' })).toBe(false)
  })
})
