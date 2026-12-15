import type { LoginMethod, PasswordSignIn } from '@mentorapredict/core/identity/signIn'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { SignInOptions } from '@/auth/signInOptions'
import { previewSignIn } from '@/dev/signInPreview'
import { createFakeAuthClient } from '@/test/fakeAuthClient'
import { renderApp } from '@/test/renderApp'

const keycloak: LoginMethod = { id: '1', kind: 'KEYCLOAK', name: 'Keycloak' }
const google: LoginMethod = { id: '2', kind: 'OIDC', name: 'Google' }
const local: LoginMethod = { id: '3', kind: 'LOCAL', name: 'Cuenta local' }
const directory: LoginMethod = { id: '4', kind: 'ACTIVE_DIRECTORY', name: 'Active Directory' }

function open(methods: LoginMethod[] | null, password: PasswordSignIn | null = null) {
  const fake = createFakeAuthClient()
  const signInOptions: SignInOptions = { loadMethods: () => Promise.resolve(methods), password }
  renderApp(fake, { signInOptions, path: '/login' })
  return fake
}

const button = (name: string) => screen.queryByRole('button', { name })

describe('sign-in methods', () => {
  it('offers every active method and nothing else until one is chosen', async () => {
    const fake = open([google, keycloak, local, directory])

    await userEvent.click(await screen.findByRole('button', { name: 'Ingresar con Keycloak' }))
    expect(fake.client.signIn).toHaveBeenCalledWith('/', '1')
    expect(button('Ingresar con Google')).toBeInTheDocument()
    expect(button('Ingresar con usuario y contraseña')).toBeInTheDocument()
    expect(button('Ingresar con Active Directory')).toBeInTheDocument()
    expect(button('Ingresar con Microsoft')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
  })

  it('shows the form of the chosen method alone, and goes back to the choice', async () => {
    open([local, keycloak], vi.fn<PasswordSignIn>())

    await userEvent.click(await screen.findByRole('button', { name: 'Ingresar con usuario y contraseña' }))
    expect(screen.getByLabelText('Usuario')).toHaveFocus()
    expect(button('Ingresar con Keycloak')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Elegir otro método' }))
    expect(button('Ingresar con Keycloak')).toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
  })

  it('shows only the form when Active Directory is the only method', async () => {
    open([directory])

    expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument()
    expect(button('Elegir otro método')).not.toBeInTheDocument()
    expect(button('Iniciar sesión')).not.toBeInTheDocument()
  })

  it('shows only the usual button when Keycloak is the only method', async () => {
    open([keycloak])

    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
  })

  it('keeps the form disabled while there is no route for it', async () => {
    open([local])

    expect(await screen.findByRole('button', { name: 'Ingresar' })).toBeDisabled()
    expect(screen.getByLabelText('Contraseña')).toBeDisabled()
    expect(screen.getByText('El ingreso con usuario y contraseña todavía no está disponible')).toBeInTheDocument()
  })

  it('sends the chosen method, rejects without a cause and forgets the password', async () => {
    const password = vi.fn<PasswordSignIn>(() => Promise.resolve('rejected'))
    open([local, directory], password)

    await userEvent.click(await screen.findByRole('button', { name: 'Ingresar con Active Directory' }))
    await userEvent.type(screen.getByLabelText('Usuario'), ' docente ')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'una clave de prueba')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(password).toHaveBeenCalledWith({ methodId: '4', username: 'docente', password: 'una clave de prueba' })
    expect(await screen.findByText('No pudimos ingresar')).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña')).toHaveValue('')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password')
  })

  it('asks for both fields before it sends anything', async () => {
    const password = vi.fn<PasswordSignIn>(() => Promise.resolve('rejected'))
    open([local], password)

    await userEvent.click(await screen.findByRole('button', { name: 'Ingresar' }))

    expect(screen.getByText('Escriba su usuario.')).toBeInTheDocument()
    expect(screen.getByText('Escriba su contraseña.')).toBeInTheDocument()
    expect(password).not.toHaveBeenCalled()
  })

  it('stays usable while the provider is open in another program', async () => {
    const signInOptions: SignInOptions = { loadMethods: () => Promise.resolve([keycloak]), password: null, opensOutside: true }
    const fake = createFakeAuthClient()
    renderApp(fake, { signInOptions, path: '/login' })

    await userEvent.click(await screen.findByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByText('Continúe en el navegador')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(fake.client.signIn).toHaveBeenCalledTimes(2)
  })

  it('says that a provider cannot be opened yet', async () => {
    const fake = open([google])

    await userEvent.click(await screen.findByRole('button', { name: 'Ingresar con Google' }))

    expect(screen.getByText('El ingreso con Google todavía no está disponible')).toBeInTheDocument()
    expect(fake.client.signIn).not.toHaveBeenCalled()
  })

  it('offers no way in and lets the person retry when the methods cannot be known', async () => {
    const loadMethods = vi
      .fn<() => Promise<LoginMethod[] | null>>()
      .mockResolvedValueOnce(null)
      .mockResolvedValue([directory])
    renderApp(createFakeAuthClient(), { path: '/login', signInOptions: { loadMethods, password: null } })

    expect(await screen.findByText('No pudimos consultar los métodos de ingreso')).toBeInTheDocument()
    expect(button('Iniciar sesión')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument()
    expect(button('Iniciar sesión')).not.toBeInTheDocument()
  })
})

describe('development preview', () => {
  it('takes the methods from the address, in that order', async () => {
    expect(await previewSignIn('?metodos=ad,google,nada')?.loadMethods?.()).toMatchObject([
      { name: 'Active Directory' },
      { name: 'Google' },
    ])
    expect(previewSignIn('')).toBeNull()
  })
})
