import { createDemoFetch } from './demoApi'
import { createDemoAuthClient } from './demoSession'
import { demoPasswordSignIn } from './demoSignIn'

describe('offline local account preview', () => {
  it('shows the first sign-in flow with invented credentials only', async () => {
    const credentials = { methodId: 'demo-local', username: 'docente', password: 'Temporal123!' }
    expect(await demoPasswordSignIn(credentials)).toBe('temporary-password')
    expect(await demoPasswordSignIn({ ...credentials, newPassword: 'OtraClave123!' })).toBe('signed-in')
    expect(await demoPasswordSignIn({ ...credentials, password: 'incorrecta' })).toBe('rejected')
  })

  it('opens a local demo session and simulates password changes without a server', async () => {
    const auth = createDemoAuthClient()
    const session = await auth.signIn({ roles: ['DOC'] })
    expect(session.status === 'signed-in' && session.session.claims.idp).toBe('propio')
    const response = await createDemoFetch(0)('/v1/password-changes', { method: 'POST' })
    expect(response.status).toBe(204)
  })
})
