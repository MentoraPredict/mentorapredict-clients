import { CODE_TEMPLATE, EMPTY_DRAFT, type ActionDraft } from '@mentorapredict/core/orm/serverActions'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import { serverActions } from '@/views/serverActions'

const SERVICE = 'mentorapredict.identity.v1.UserService'
const LIST_PATH = '/settings/server-actions'
const CODE = 'Código Java'

beforeEach(() => serverActions.clear())
afterEach(() => serverActions.clear())

async function open(path = LIST_PATH) {
  const fake = createFakeApi()
  await renderSignedIn(path, { api: fake.api })
  return fake
}
const table = () => screen.findByRole('table', { name: 'Acciones de servidor' })
const strip = () => screen.getByRole('navigation', { name: 'Ruta de navegación' }).parentElement!
const mine = (extra: Partial<ActionDraft> = {}) => {
  const created = serverActions.create({ ...EMPTY_DRAFT, name: 'Mi acción', code: 'return null;', ...extra })
  if (!created.ok) throw new Error('not created')
  return created.action
}
const customOnes = () => serverActions.list().filter((action) => action.source === 'custom')

describe('the server actions, in Configuración', () => {
  it('is an option of its own that asks the server for nothing, and says that it is in development', async () => {
    const { fetcher } = await open()
    await table()
    expect(screen.getByRole('heading', { level: 1, name: 'Acciones de servidor' })).toBeInTheDocument()
    expect(screen.getByText('En desarrollo')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Llamadas' })).not.toBeInTheDocument()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('has no log of calls and no simulated server: the page is the table', async () => {
    await open()
    await table()
    expect(screen.queryByText('Registro de llamadas')).not.toBeInTheDocument()
    expect(screen.queryByText('Servidor simulado')).not.toBeInTheDocument()
  })

  it('lists the actions that the system uses, one for each gRPC method of the models, with where they come from', async () => {
    await open()
    const rows = within(await table()).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)
    const list = within(rows[0]!)
    expect(list.getByRole('link', { name: 'Listar identity.user' })).toHaveAttribute('href', `${LIST_PATH}/system.${SERVICE}%2FListUsers`)
    expect(list.getByText('identity.user')).toBeInTheDocument()
    expect(list.getByText('Ejecutar código Java')).toBeInTheDocument()
    expect(list.getByText('Del sistema')).toBeInTheDocument()
    expect(list.getByText('Activa')).toBeInTheDocument()
  })

  it('lists the actions of the person after the ones of the system', async () => {
    mine({ active: false })
    await open()
    const rows = within(await table()).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(4)
    const row = within(rows[3]!)
    expect(row.getByRole('link', { name: 'Mi acción' })).toBeInTheDocument()
    expect(row.getByText('Personalizada')).toBeInTheDocument()
    expect(row.getByText('Ninguno')).toBeInTheDocument()
    expect(row.getByText('Inactiva')).toBeInTheDocument()
  })

  it('has the button to make a new action', async () => {
    await open()
    await table()
    expect(screen.getByRole('link', { name: 'Nueva acción' })).toHaveAttribute('href', `${LIST_PATH}/new`)
  })
})

describe('the form of an action', () => {
  const idOf = (method: string) => `${LIST_PATH}/system.${SERVICE}%2F${method}`

  it('opens one of the system read-only, with its Java and its tabs, and says how to make an own one', async () => {
    await open(idOf('UpdateUser'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Actualizar identity.user' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Código', 'Seguridad', 'Ayuda'])
    expect(screen.getByText('Esta acción es del sistema')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre de acción')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Modelo')).toBeDisabled()
    const code = screen.getByRole('textbox', { name: CODE })
    expect(code).toHaveAttribute('readonly')
    expect((code as HTMLTextAreaElement).value).toContain(`services.grpc("${SERVICE}", "UpdateUser", request)`)
    expect(screen.getByText('Ejecutar código Java', { selector: 'div' })).toBeInTheDocument()
    // It does not run anything: there is no button for it.
    expect(screen.queryByRole('button', { name: 'Ejecutar' })).not.toBeInTheDocument()
    // Nothing to save and nothing to delete.
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    await userEvent.click(within(strip()).getByRole('button', { name: 'Acciones' }))
    expect(screen.getByRole('menuitem', { name: 'Duplicar' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Eliminar' })).not.toBeInTheDocument()
  })

  it('makes a copy of an action of the system, as one of the person, with its code, and opens it', async () => {
    await open(idOf('ListUsers'))
    await screen.findByRole('heading', { level: 1, name: 'Listar identity.user' })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Acciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicar' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Listar identity.user (copia)' })).toBeInTheDocument()
    expect(screen.getByText('Personalizada')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre de acción')).not.toHaveAttribute('readonly')
    expect(screen.getByRole('textbox', { name: CODE })).not.toHaveAttribute('readonly')
    expect((screen.getByRole('textbox', { name: CODE }) as HTMLTextAreaElement).value).toContain(`"${SERVICE}", "ListUsers"`)
    expect(customOnes()).toHaveLength(1)
  })

  it('makes a new action that starts with an example, says what is missing, and then keeps it', async () => {
    await open(`${LIST_PATH}/new`)
    expect(await screen.findByRole('heading', { level: 1, name: 'Nueva acción de servidor' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: CODE })).toHaveValue(CODE_TEMPLATE)
    // Save and discard are in front of the breadcrumbs, as everywhere.
    expect(within(strip()).getByRole('button', { name: 'Descartar' })).toBeInTheDocument()

    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Escriba el nombre de la acción.')).toBeInTheDocument()
    expect(customOnes()).toHaveLength(0)

    await userEvent.type(screen.getByLabelText('Nombre de acción'), 'Cerrar sesiones')
    await userEvent.selectOptions(screen.getByLabelText('Modelo'), 'identity.user')
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(customOnes()).toHaveLength(1))
    expect(serverActions.list().at(-1)).toMatchObject({ name: 'Cerrar sesiones', model: 'identity.user', code: CODE_TEMPLATE, source: 'custom' })
    // It opens the saved action, which is now an existing one with nothing left to save.
    expect(await screen.findByRole('heading', { level: 1, name: 'Cerrar sesiones' })).toBeInTheDocument()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('does not save code that does not pass the check, and shows the mistakes with their lines', async () => {
    await open(`${LIST_PATH}/new`)
    await screen.findByRole('heading', { level: 1, name: 'Nueva acción de servidor' })
    await userEvent.type(screen.getByLabelText('Nombre de acción'), 'Rota')
    fireEvent.change(screen.getByRole('textbox', { name: CODE }), { target: { value: 'var a = "sin cerrar;\nfoo(' } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText(/Línea 1: falta cerrar las comillas/)).toBeInTheDocument()
    expect(screen.getByText(/Línea 2: falta cerrar «\(» con «\)»/)).toBeInTheDocument()
    expect(customOnes()).toHaveLength(0)

    fireEvent.change(screen.getByRole('textbox', { name: CODE }), { target: { value: 'return null;' } })
    expect(screen.queryByText(/falta cerrar/)).not.toBeInTheDocument()
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(customOnes()).toHaveLength(1))
  })

  it('changes the code of an action of the person, and discards what was not saved', async () => {
    const created = mine()
    await open(`${LIST_PATH}/${created.id}`)
    expect(await screen.findByRole('heading', { level: 1, name: 'Mi acción' })).toBeInTheDocument()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('textbox', { name: CODE }), { target: { value: 'return 1;' } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Descartar' }))
    expect(screen.getByRole('textbox', { name: CODE })).toHaveValue('return null;')
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('textbox', { name: CODE }), { target: { value: 'return 1;' } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(serverActions.get(created.id)?.code).toBe('return 1;'))
  })

  it('keeps the permission and the help in their tabs', async () => {
    const created = mine()
    await open(`${LIST_PATH}/${created.id}`)
    await screen.findByRole('heading', { level: 1, name: 'Mi acción' })
    await userEvent.click(screen.getByRole('tab', { name: 'Seguridad' }))
    await userEvent.type(screen.getByLabelText('Permiso necesario'), 'identity.user.write')
    await userEvent.click(screen.getByRole('tab', { name: 'Ayuda' }))
    await userEvent.type(screen.getByLabelText('Para qué sirve'), 'Prueba')
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(serverActions.get(created.id)).toMatchObject({ permission: 'identity.user.write', help: 'Prueba' }))
  })

  it('deletes an action of the person only after asking', async () => {
    const created = mine()
    await open(`${LIST_PATH}/${created.id}`)
    await screen.findByRole('heading', { level: 1, name: 'Mi acción' })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Acciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    expect(screen.getByText('¿Eliminar la acción?')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(serverActions.get(created.id)).toBeDefined()

    await userEvent.click(within(strip()).getByRole('button', { name: 'Acciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }))
    await waitFor(() => expect(serverActions.get(created.id)).toBeUndefined())
    expect(await table()).toBeInTheDocument()
  })

  it('says when there is no such action', async () => {
    await open(`${LIST_PATH}/nope`)
    expect(await screen.findByText('Acción no encontrada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a las acciones' })).toHaveAttribute('href', LIST_PATH)
  })
})
