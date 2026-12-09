import { vi } from 'vitest'
import type { AuthClient, Session, SessionListener, SignInResult } from '@/auth/authClient'

export const session = (roles: string[], extra: Partial<Session['claims']> = {}): Session => ({
  claims: { sub: 'user-1', roles, tid: 'tenant-1', idp: 'propio', ...extra },
})

/** A fake identity provider: it records the calls and lets a test emit session events. */
export function createFakeAuthClient(result?: SignInResult) {
  let listener: SessionListener | null = null
  const client = {
    canResume: vi.fn(() => false),
    resume: vi.fn<AuthClient['resume']>(() => Promise.resolve()),
    signIn: vi.fn<AuthClient['signIn']>(() => Promise.resolve()),
    completeSignIn: vi.fn<AuthClient['completeSignIn']>(() =>
      result ? Promise.resolve(result) : Promise.reject(new Error('No sign-in to complete')),
    ),
    signOut: vi.fn<AuthClient['signOut']>(() => Promise.resolve()),
    getAccessToken: vi.fn<AuthClient['getAccessToken']>(() => Promise.resolve('fake-token')),
    subscribe: vi.fn((next: SessionListener) => {
      listener = next
      return () => {
        listener = null
      }
    }),
  } satisfies AuthClient

  return {
    client,
    expire: () => listener?.onExpired(),
    renew: (next: Session) => listener?.onRenewed(next),
  }
}
