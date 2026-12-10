import { createApiClient } from '@mentorapredict/core/api'
import { fireEvent, render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import type { AuthClient } from '@/auth/authClient'
import type { Services } from '@/auth/createSession'
import { SessionProvider, useSessionContext } from '@/workspace/SessionContext'
import { SignInScreen } from './SignInScreen'

const METRICS = { frame: { x: 0, y: 0, width: 360, height: 740 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }
const claims = { sub: 'a', tid: 'b', roles: ['ADM'] }

const fakeAuth = (changes: Partial<AuthClient> = {}): AuthClient => ({
  signIn: jest.fn(async () => ({ status: 'cancelled' as const })),
  resume: jest.fn(async () => ({ status: 'none' as const })),
  signOut: jest.fn(async () => undefined),
  getAccessToken: async () => null,
  ...changes,
})

function Start() {
  const { session } = useSessionContext()
  return session ? <Text>Con sesión</Text> : <SignInScreen />
}

const KEYCLOAK = async () => [{ id: 'method-1', kind: 'KEYCLOAK' as const, name: 'Keycloak' }]

const open = (auth: AuthClient | null, loadMethods: Services['loadMethods'] = KEYCLOAK) =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SessionProvider services={{ auth, api: createApiClient('', async () => null), loadMethods, demo: null }}>
        <Start />
      </SessionProvider>
    </SafeAreaProvider>,
  )

const signInButton = () => screen.findByRole('button', { name: 'Iniciar sesión' })

describe('real sign-in', () => {
  it('says that a build without settings cannot sign in', async () => {
    await open(null)
    expect(screen.getByText('El ingreso todavía no está disponible')).toBeOnTheScreen()
  })

  it('opens the sign-in of Keycloak and enters', async () => {
    const auth = fakeAuth({ signIn: jest.fn(async () => ({ status: 'signed-in' as const, session: { claims } })) })
    await open(auth)

    await fireEvent.press(await signInButton())

    expect(await screen.findByText('Con sesión')).toBeOnTheScreen()
    expect(auth.signIn).toHaveBeenCalledWith({ methodId: 'method-1' })
  })

  it('recovers the kept session without asking anything', async () => {
    await open(fakeAuth({ resume: async () => ({ status: 'signed-in', session: { claims } }) }))
    expect(await screen.findByText('Con sesión')).toBeOnTheScreen()
  })

  it('offers to try again when the kept session cannot be recovered', async () => {
    const resume = jest
      .fn<ReturnType<AuthClient['resume']>, []>()
      .mockResolvedValueOnce({ status: 'unavailable' })
      .mockResolvedValue({ status: 'signed-in', session: { claims } })
    await open(fakeAuth({ resume }))

    await fireEvent.press(await screen.findByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Con sesión')).toBeOnTheScreen()
  })

  it.each([
    ['unavailable', 'El servidor no responde'],
    ['failed', 'No pudimos ingresar'],
  ] as const)('explains a sign-in that ends %s', async (status, title) => {
    await open(fakeAuth({ signIn: async () => ({ status }) }))
    await fireEvent.press(await signInButton())
    expect(await screen.findByText(title)).toBeOnTheScreen()
  })

  it('says that an account without a role cannot enter, and lets it leave', async () => {
    const auth = fakeAuth({ resume: async () => ({ status: 'signed-in', session: { claims: { ...claims, roles: [] } } }) })
    await open(auth)

    await fireEvent.press(await screen.findByRole('button', { name: 'Cerrar sesión' }))

    expect(auth.signOut).toHaveBeenCalled()
    expect(screen.queryByText('Su cuenta no tiene un rol en la institución')).not.toBeOnTheScreen()
  })
})

describe('methods of the institution', () => {
  it('shows only the active ones that the server answers', async () => {
    await open(fakeAuth(), async () => [
      { id: '1', kind: 'OIDC', name: 'Google' },
      { id: '2', kind: 'ACTIVE_DIRECTORY', name: 'Active Directory' },
    ])

    expect(await screen.findByRole('button', { name: 'Ingresar con Google' })).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Ingresar con Active Directory' })).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Iniciar sesión' })).not.toBeOnTheScreen()
  })

  it('says that the server does not answer, offers no way in and asks again', async () => {
    const load = jest
      .fn<ReturnType<NonNullable<Services['loadMethods']>>, []>()
      .mockResolvedValueOnce(null)
      .mockResolvedValue([{ id: '1', kind: 'KEYCLOAK', name: 'Keycloak' }])
    await open(fakeAuth(), load)

    expect(await screen.findByText('No pudimos consultar las formas de ingreso')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: 'Iniciar sesión' })).not.toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a consultar' }))

    expect(await signInButton()).toBeOnTheScreen()
    expect(screen.queryByText('No pudimos consultar las formas de ingreso')).not.toBeOnTheScreen()
    expect(load).toHaveBeenCalledTimes(2)
  })
})
