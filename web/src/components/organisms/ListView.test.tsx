import { USER_LIST_VIEW, USER_MODEL } from '@mentorapredict/core/identity/userViews'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ListView } from './ListView'

const USERS = [
  { userId: 'u 1', name: 'Ana Mora', username: 'amora', email: 'ana@ue.ec', method: 'LOCAL' },
  { userId: 'u2', name: 'Luis Ríos', username: 'lrios', email: 'luis@ue.ec', method: 'KEYCLOAK' },
]

const show = (view: typeof USER_LIST_VIEW = USER_LIST_VIEW) =>
  render(
    <MemoryRouter>
      <ListView view={view} fields={USER_MODEL.fields} keyField={USER_MODEL.key} rows={USERS} />
    </MemoryRouter>,
  )

const rows = () => within(screen.getByRole('table', { name: 'Usuarios' })).getAllByRole('row').slice(1)

describe('ListView', () => {
  it('has the columns of the view, with the labels of the model and the text of a selection', () => {
    show()
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent?.trim())).toEqual(['Nombre completo', 'Usuario', 'Correo', 'Forma de ingreso'])
    expect(rows()).toHaveLength(2)
    expect(within(rows()[0]!).getByText('Cuenta local')).toBeInTheDocument()
  })

  it('makes the row a link with the identifier in the address', () => {
    show()
    expect(screen.getByRole('link', { name: /Ana Mora/ })).toHaveAttribute('href', '/users/u%201')
  })

  it('searches in the fields of the view, with the text of the options', async () => {
    show({ ...USER_LIST_VIEW, searchFields: ['name', 'method'] })
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), 'keycloak{Enter}')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Luis Ríos')
  })

  it('leaves out a column that a module hides', () => {
    render(
      <MemoryRouter>
        <ListView
          view={{ ...USER_LIST_VIEW, columns: USER_LIST_VIEW.columns.map((column) => (column.id === 'email' ? { ...column, invisible: true } : column)) }}
          fields={USER_MODEL.fields}
          keyField="userId"
          rows={USERS}
        />
      </MemoryRouter>,
    )
    expect(screen.queryByRole('columnheader', { name: /Correo/ })).not.toBeInTheDocument()
  })
})
