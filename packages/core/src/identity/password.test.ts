import { describe, expect, it } from 'vitest'
import { validateNewPassword } from './password'

describe('validateNewPassword', () => {
  it('checks length, equality, confirmation and username without case sensitivity', () => {
    expect(validateNewPassword('maria', 'previous', 'safe-password', 'safe-password')).toBe(true)
    expect(validateNewPassword('maria', 'previous', 'short', 'short')).toBe(false)
    expect(validateNewPassword('maria', 'previous', 'x'.repeat(129), 'x'.repeat(129))).toBe(false)
    expect(validateNewPassword('maria', 'previous', 'previous', 'previous')).toBe(false)
    expect(validateNewPassword('maria', 'previous', 'safe-password', 'different')).toBe(false)
    expect(validateNewPassword('maria', 'previous', 'SafeMARIA123', 'SafeMARIA123')).toBe(false)
  })
})
