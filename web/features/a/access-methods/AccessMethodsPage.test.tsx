import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const READ = 'GET /v1/access-providers'
const ADD = 'POST /v1/access-providers'
const SAVE = 'PUT /v1/access-providers'

const OWN = { id: 'a1111111-1111-4111-8111-111111111111', kind: 'KEYCLOAK', name: 'Cuentas propias', enabled: true, available: true }
const GOOGLE = { id: 'b2222222-2222-4222-8222-222222222222', kind: 'OIDC', name: 'Google', enabled: false, available: true }
const DIRECTORY = { id: 'c3333333-3333-4333-8333-333333333333', kind: 'ACTIVE_DIRECTORY', name: 'Directorio', enabled: false, available: false }
const configured = { providers: [OWN, GOOGLE, DIRECTORY] }

const list = () => screen.getByRole('list', { name: /Proveedores de acceso/ })
const names = () => within(list()).getAllByRole('heading').map((heading) => heading.textContent)
const active = (name: string) => screen.getByRole('checkbox', { name: new RegExp(`^Activo ?: ${name}$`) })
const save = () => userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

async function open(routes: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi({ [READ]: { status: 200, body: configured }, ...routes })
  await renderSignedIn('/metodos-de-acceso', { api: fake.api })
  await screen.findByRole('list', { name: /Proveedores de acceso/ })
  return fake
}

async function add(name: string) {
  await userEvent.type(screen.getByLabelText('Nombre del proveedor'), name)
  await userEvent.click(screen.getByRole('button', { name: 'Añadir proveedor' }))
}

describe('access providers', () => {
  it('does not let an unavailable provider be turned on', async () => {
    await open()
    expect(active('Directorio')).toBeDisabled()
    expect(screen.getByText('Todavía no disponible.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled()
  })

  it('changes the order with the keyboard, keeps the focus and saves every provider', async () => {
    const { sent } = await open({ [SAVE]: { status: 200, body: { providers: [GOOGLE, OWN, DIRECTORY] } } })

    screen.getByRole('button', { name: 'Subir Google' }).focus()
    await userEvent.keyboard('{Enter}')

    expect(names()).toEqual(['Google', 'Cuentas propias', 'Directorio'])
    // It reached the top, so the focus moves to the button that still works.
    expect(screen.getByRole('button', { name: 'Bajar Google' })).toHaveFocus()
    expect(screen.getByText('Google: posición 1 de 3.')).toBeInTheDocument()

    await save()
    expect(await screen.findByText('Configuración guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([
      {
        keepLocalAccounts: false,
        providers: [
          { id: GOOGLE.id, enabled: false },
          { id: OWN.id, enabled: true },
          { id: DIRECTORY.id, enabled: false },
        ],
      },
    ])
  })

  it('keeps local accounts when activating another provider', async () => {
    const local = { id: 'local', kind: 'LOCAL', name: 'Cuentas locales', enabled: true, available: true }
    const result = { providers: [local, { ...GOOGLE, enabled: true }] }
    const { sent } = await open({ [READ]: { status: 200, body: { providers: [local, GOOGLE] } }, [SAVE]: { status: 200, body: result } })
    await userEvent.click(active('Google'))
    await save()
    expect(await screen.findByText('Configuración guardada')).toBeInTheDocument()
    expect(sent(SAVE)).toEqual([{ keepLocalAccounts: true, providers: [{ id: 'local', enabled: true }, { id: GOOGLE.id, enabled: true }] }])
  })

  it('shows why the last active provider cannot be turned off and keeps the previous settings', async () => {
    await open({ [SAVE]: { status: 409, body: { detail: 'At least one access provider must stay active' } } })
    await userEvent.click(active('Cuentas propias'))
    await save()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Debe quedar al menos un proveedor activo. Se mantiene la configuración anterior.',
    )
    expect(active('Cuentas propias')).toBeChecked()
  })

  it('offers to load again when the list changed on the server', async () => {
    await open({ [SAVE]: { status: 400 } })
    await userEvent.click(active('Google'))
    await save()
    await userEvent.click(await screen.findByRole('button', { name: 'Volver a cargar' }))
    expect(await screen.findByRole('list', { name: /Proveedores de acceso/ })).toBeInTheDocument()
    expect(active('Google')).not.toBeChecked()
  })

  it('adds a provider, turned off, without losing the unsaved changes', async () => {
    const created = { id: 'd4444444-4444-4444-8444-444444444444', kind: 'OIDC', name: 'Microsoft', enabled: false, available: true }
    const { sent } = await open({ [ADD]: { status: 201, body: created } })
    await userEvent.click(active('Google'))
    await add('Microsoft')

    expect(await screen.findByText('Proveedor “Microsoft” añadido')).toBeInTheDocument()
    expect(names()).toEqual(['Cuentas propias', 'Google', 'Directorio', 'Microsoft'])
    expect(active('Microsoft')).not.toBeChecked()
    expect(active('Google')).toBeChecked()
    expect(sent(ADD)).toEqual([{ kind: 'OIDC', name: 'Microsoft' }])
  })

  it('shows why a provider was not added', async () => {
    await open({ [ADD]: { status: 409, body: { detail: 'The institution has a provider with that name' } } })
    await add('Google')

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un proveedor con ese nombre.')
    expect(names()).toHaveLength(3)
  })

  it('offers to load again when the first load fails', async () => {
    const { api } = createFakeApi({ [READ]: [{ status: 503 }, { status: 200, body: configured }] })
    await renderSignedIn('/metodos-de-acceso', { api })
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('list', { name: /Proveedores de acceso/ })).toBeInTheDocument()
  })
})
