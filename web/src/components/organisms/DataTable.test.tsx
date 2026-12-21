import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { DataTable, type Column } from './DataTable'

interface Person {
  id: string
  name: string
  email: string
  team: string[]
  active: boolean
}

const PEOPLE: Person[] = [
  { id: '1', name: 'María López', email: 'maria@escuela.ec', team: ['Docentes', 'Dirección'], active: true },
  { id: '2', name: 'José Pérez', email: 'jose@escuela.ec', team: ['Docentes'], active: false },
  { id: '3', name: 'Ana Mora', email: 'ana@correo.com', team: ['Familias'], active: true },
  { id: '4', name: 'Luis Ríos', email: 'luis@correo.com', team: [], active: true },
]

const COLUMNS: readonly Column<Person>[] = [
  { id: 'name', label: 'Nombre', sort: (person) => person.name, cell: (person) => person.name },
  { id: 'email', label: 'Correo', sort: (person) => person.email, cell: (person) => person.email },
  { id: 'team', label: 'Equipos', cell: (person) => person.team.join(', ') },
]

const SEARCH: SearchConfig<Person> = {
  fields: [
    { id: 'name', label: 'Nombre', text: (person) => person.name },
    { id: 'email', label: 'Correo', text: (person) => person.email },
  ],
  filters: [
    { id: 'active', label: 'Activos', group: 'Estado', test: (person) => person.active },
    { id: 'inactive', label: 'Inactivos', group: 'Estado', test: (person) => !person.active },
  ],
  groups: [{ id: 'team', label: 'Equipo', keys: (person) => person.team }],
}

function show(props: Partial<Parameters<typeof DataTable<Person>>[0]> = {}) {
  render(
    <DataTable caption="Personas" columns={COLUMNS} rows={PEOPLE} rowKey={(person) => person.id} search={SEARCH} {...props} />,
  )
}

const bodyNames = () =>
  within(screen.getByRole('table', { name: 'Personas' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent ?? '')

const search = (text: string) => userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), `${text}{Enter}`)
const openFilters = () => userEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
const openGroups = () => userEvent.click(screen.getByRole('button', { name: /^Agrupar por/ }))

describe('DataTable', () => {
  it('shows the rows, the columns and how many there are', () => {
    show({ actions: <button type="button">Nuevo</button> })
    expect(screen.getByRole('columnheader', { name: /Nombre/ })).toBeInTheDocument()
    expect(bodyNames()).toHaveLength(4)
    expect(screen.getByText('1–4 de 4')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nuevo' })).toBeInTheDocument()
  })

  it('has no search bar without a search', () => {
    render(<DataTable caption="Personas" columns={COLUMNS} rows={PEOPLE} rowKey={(person) => person.id} />)
    expect(screen.queryByRole('search')).not.toBeInTheDocument()
    expect(bodyNames()).toHaveLength(4)
  })

  it('orders by a column up, down and back to the original order', async () => {
    show()
    const header = screen.getByRole('columnheader', { name: /Nombre/ })
    await userEvent.click(within(header).getByRole('button'))
    expect(header).toHaveAttribute('aria-sort', 'ascending')
    expect(bodyNames()[0]).toContain('Ana Mora')
    await userEvent.click(within(header).getByRole('button'))
    expect(header).toHaveAttribute('aria-sort', 'descending')
    expect(bodyNames()[0]).toContain('María López')
    await userEvent.click(within(header).getByRole('button'))
    expect(header).not.toHaveAttribute('aria-sort')
    expect(within(screen.getByRole('columnheader', { name: 'Equipos' })).queryByRole('button')).not.toBeInTheDocument()
  })

  it('turns a text into a chip that filters, and removes it with its button or with the backspace key', async () => {
    show()
    await search('maria')
    expect(bodyNames()).toHaveLength(1)
    expect(screen.getByText('Todo:')).toBeInTheDocument()
    expect(screen.getByText('1–1 de 1')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Todo: maria' }))
    expect(bodyNames()).toHaveLength(4)

    await search('ana')
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), '{Backspace}')
    expect(bodyNames()).toHaveLength(4)
  })

  it('takes a text back to the box when its chip is pressed, to correct it', async () => {
    show()
    const input = screen.getByRole('combobox', { name: 'Buscar' })
    await search('hola')
    expect(screen.getByText('Ningún resultado con esos criterios.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Editar Todo: hola' }))
    expect(input).toHaveValue('hola')
    expect(input).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Quitar Todo: hola' })).not.toBeInTheDocument()
    expect(bodyNames()).toHaveLength(4)

    await userEvent.clear(input)
    await userEvent.type(input, 'jose{Enter}')
    expect(bodyNames()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Editar Todo: jose' })).toBeInTheDocument()
  })

  it('corrects one text of a chip without touching the others, and keeps its field', async () => {
    show()
    const input = screen.getByRole('combobox', { name: 'Buscar' })
    await userEvent.type(input, 'ana{ArrowDown}{ArrowDown}{Enter}')
    await userEvent.type(input, 'luis{ArrowDown}{ArrowDown}{Enter}')
    expect(screen.getByRole('button', { name: 'Editar Correo: ana' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar Correo: luis' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Editar Correo: ana' }))
    expect(input).toHaveValue('ana')
    expect(screen.getByRole('button', { name: 'Editar Correo: luis' })).toBeInTheDocument()

    // Enter puts it back in the same field.
    await userEvent.type(input, '{Enter}')
    expect(screen.getByRole('button', { name: 'Editar Correo: ana' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar Correo: luis' })).toBeInTheDocument()
  })

  it('leaves the chip as it was when a correction is cancelled with Escape', async () => {
    show()
    const input = screen.getByRole('combobox', { name: 'Buscar' })
    await search('maria')
    await userEvent.click(screen.getByRole('button', { name: 'Editar Todo: maria' }))
    await userEvent.type(input, 'xyz{Escape}')

    expect(input).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Editar Todo: maria' })).toBeInTheDocument()
    expect(bodyNames()).toHaveLength(1)
  })

  it('opens the filters, with the option marked, when a filter chip is pressed', async () => {
    show()
    await openFilters()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Activos' }))
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }))

    await userEvent.click(screen.getByRole('button', { name: 'Editar Estado: Activos' }))
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Activos' })).toBeChecked()
  })

  it('opens the groupings when the chip of the groups is pressed', async () => {
    show()
    await openGroups()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Equipo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }))

    await userEvent.click(screen.getByRole('button', { name: 'Editar Agrupado por: Equipo' }))
    expect(screen.getByRole('dialog', { name: 'Agrupar por' })).toBeInTheDocument()
  })

  it('looks only in the field that the person picks', async () => {
    show()
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), 'correo.com')
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Buscar en todo: correo.com',
      'Buscar en nombre: correo.com',
      'Buscar en correo: correo.com',
    ])
    await userEvent.click(screen.getByRole('option', { name: /Buscar en nombre/ }))
    expect(screen.getByText('Ningún resultado con esos criterios.')).toBeInTheDocument()
  })

  it('moves among the suggestions with the arrows and leaves them with Escape', async () => {
    show()
    const input = screen.getByRole('combobox', { name: 'Buscar' })
    await userEvent.type(input, 'ana{ArrowDown}{ArrowDown}{ArrowUp}{ArrowUp}{ArrowUp}')
    expect(screen.getByRole('option', { name: /Buscar en correo/ })).toHaveAttribute('aria-selected', 'true')
    await userEvent.type(input, '{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('filters from the panel and shows the filter as a chip', async () => {
    show()
    await openFilters()
    expect(screen.getByRole('dialog', { name: 'Filtros' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Activos' }))
    expect(bodyNames()).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Quitar Estado: Activos' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Inactivos' }))
    expect(bodyNames()).toHaveLength(4)
  })

  it('groups with the groups closed, opens them and counts the rows of each one', async () => {
    show()
    await openGroups()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Equipo' }))
    const groups = screen.getAllByRole('button', { name: /^Equipo:/ })
    expect(groups.map((group) => group.textContent)).toEqual([
      'Equipo: Dirección(1)',
      'Equipo: Docentes(2)',
      'Equipo: Familias(1)',
      'Equipo: Sin valor(1)',
    ])
    expect(groups[1]).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('José Pérez')).not.toBeInTheDocument()
    expect(screen.getByText('4 resultados en 4 grupos')).toBeInTheDocument()

    await userEvent.click(groups[1]!)
    expect(groups[1]).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('José Pérez')).toBeInTheDocument()
    await userEvent.click(groups[1]!)
    expect(screen.queryByText('José Pérez')).not.toBeInTheDocument()
  })

  it('shows the filters and the groupings as two icons, with how many are in use', async () => {
    show()
    expect(screen.getByRole('button', { name: 'Filtros' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agrupar por' })).toBeInTheDocument()

    await openFilters()
    await userEvent.click(screen.getByRole('checkbox', { name: 'Activos' }))
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Filtros, 1 activo' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agrupar por' })).toBeInTheDocument()
  })

  it('opens each panel in its own dialog and closes it with Escape, giving the focus back', async () => {
    show()
    await openGroups()
    expect(screen.getByRole('dialog', { name: 'Agrupar por' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Filtros' })).not.toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agrupar por' })).toHaveFocus()
  })

  it('does not offer a panel that the list does not have', () => {
    show({ search: { fields: SEARCH.fields } })
    expect(screen.queryByRole('button', { name: /^Filtros/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Agrupar por/ })).not.toBeInTheDocument()
  })

  it('tells when nothing matches and offers to clear the search', async () => {
    show()
    await search('zzz')
    expect(screen.getByText('Ningún resultado con esos criterios.')).toBeInTheDocument()
    expect(screen.getByText('0 resultados')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar los criterios' }))
    expect(bodyNames()).toHaveLength(4)
  })

  it('offers to take out only the last criterion, so that the person sees what it was hiding', async () => {
    show()
    await search('ana')
    // Two texts in the same field are alternatives; one in another field narrows the first.
    await userEvent.type(screen.getByRole('combobox', { name: 'Buscar' }), 'zzz{ArrowDown}{Enter}')
    expect(screen.getByText('Ningún resultado con esos criterios.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar el último criterio' }))
    expect(screen.getByText('Todo:')).toBeInTheDocument()
    expect(bodyNames()).toHaveLength(1)
    expect(bodyNames()[0]).toContain('Ana Mora')
  })

  it('tells what the list is for and offers the first step when it is empty', () => {
    show({ rows: [], emptyText: 'Aún no hay personas.', emptyHelp: 'Cree la primera persona.', emptyAction: <button type="button">Crear la primera</button> })
    expect(screen.getByText('Cree la primera persona.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Crear la primera' })).toBeInTheDocument()
  })

  it('makes the whole row one link: the first cell holds the only link, named after the row', async () => {
    const inner = vi.fn()
    render(
      <MemoryRouter>
        <DataTable
          caption="Personas"
          columns={[...COLUMNS, { id: 'act', label: 'Acción', cell: (person: Person) => <button type="button" onClick={inner}>{`Ver ${person.id}`}</button> }]}
          rows={PEOPLE}
          rowKey={(person) => person.id}
          rowLabel={(person) => person.name}
          rowHref={(person) => `/personas/${person.id}`}
        />
      </MemoryRouter>,
    )
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(4)
    expect(screen.getByRole('link', { name: 'Ana Mora' })).toHaveAttribute('href', '/personas/3')
    expect(screen.getByRole('link', { name: 'Ana Mora' }).closest('td')).toBe(within(screen.getByRole('link', { name: 'Ana Mora' }).closest('tr')!).getAllByRole('cell')[0])

    await userEvent.click(screen.getByRole('button', { name: 'Ver 2' }))
    expect(inner).toHaveBeenCalledTimes(1)
  })

  it('keeps the box of a row above the link of the row, so that it can still be ticked', async () => {
    render(
      <MemoryRouter>
        <DataTable
          caption="Personas"
          columns={COLUMNS}
          rows={PEOPLE}
          rowKey={(person) => person.id}
          rowLabel={(person) => person.name}
          rowHref={(person) => `/personas/${person.id}`}
          bulkActions={[{ id: 'do', label: 'Hacer algo', run: () => undefined }]}
        />
      </MemoryRouter>,
    )
    const box = screen.getByRole('checkbox', { name: 'Seleccionar Ana Mora' })
    expect(box.closest('td')).toHaveClass('z-10')
    await userEvent.click(box)
    expect(box).toBeChecked()
  })

  it('says what to do when there is nothing to list', () => {
    show({ rows: [], emptyText: 'Aún no hay personas.' })
    expect(screen.getByText('Aún no hay personas.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Quitar los criterios' })).not.toBeInTheDocument()
  })

  it('shows pages and goes back to the first one when the search changes', async () => {
    show({ pageSize: 3 })
    expect(bodyNames()).toHaveLength(3)
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(bodyNames()).toHaveLength(1)
    expect(screen.getByText('4–4 de 4')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()
    await search('o')
    expect(screen.queryByText('Página 2 de 2')).not.toBeInTheDocument()
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled()
  })

  describe('the pager', () => {
    const MANY: Person[] = Array.from({ length: 30 }, (_, index) => ({
      id: String(index),
      name: `Persona ${String(index + 1).padStart(2, '0')}`,
      email: `p${index}@escuela.ec`,
      team: [],
      active: true,
    }))

    it('is above the table, with the count and the buttons', () => {
      show({ rows: MANY })
      const counter = screen.getByText('1–15 de 30')
      const table = screen.getByRole('table', { name: 'Personas' })
      expect(counter.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Siguiente' }).compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('lets the person choose how many rows each page has, and goes back to the first page', async () => {
      show({ rows: MANY })
      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
      expect(screen.getByText('16–30 de 30')).toBeInTheDocument()

      await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Filas por página' }), '25')
      expect(screen.getByText('1–25 de 30')).toBeInTheDocument()
      expect(bodyNames()).toHaveLength(25)
      expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()

      await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Filas por página' }), '50')
      expect(screen.getByText('1–30 de 30')).toBeInTheDocument()
      expect(screen.queryByRole('navigation', { name: 'Páginas de la tabla' })).not.toBeInTheDocument()
    })

    it('starts with the size that the screen asks for, even if it is not a usual one', () => {
      show({ rows: MANY, pageSize: 20 })
      expect(screen.getByRole('combobox', { name: 'Filas por página' })).toHaveValue('20')
      expect(screen.getByText('1–20 de 30')).toBeInTheDocument()
    })

    it('does not offer the size when the list is short', () => {
      show()
      expect(screen.queryByRole('combobox', { name: 'Filas por página' })).not.toBeInTheDocument()
    })
  })

  describe('selection and actions on several rows', () => {
    const toolbar = () => screen.getByRole('toolbar', { name: 'Acciones sobre la selección' })
    const pick = (name: string) => userEvent.click(screen.getByRole('checkbox', { name: `Seleccionar ${name}` }))

    function withActions(props: Partial<Parameters<typeof DataTable<Person>>[0]> = {}) {
      const run = vi.fn()
      show({ bulkActions: [{ id: 'do', label: 'Hacer algo', run }], rowLabel: (person: Person) => person.name, ...props })
      return run
    }

    it('has no boxes when there are no actions', () => {
      show()
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    })

    it('shows how many rows are selected and runs the action with exactly those rows', async () => {
      const run = withActions()
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()

      await pick('María López')
      await pick('Ana Mora')
      expect(within(toolbar()).getByRole('status')).toHaveTextContent('2 seleccionados')

      await userEvent.click(within(toolbar()).getByRole('button', { name: 'Hacer algo' }))
      expect(run).toHaveBeenCalledTimes(1)
      expect(run.mock.calls[0]![0].map((person: Person) => person.name)).toEqual(['María López', 'Ana Mora'])
    })

    it('says "1 seleccionado" for one and lets the action clear the selection', async () => {
      const run = withActions()
      run.mockImplementation((_rows, { clear }: { clear: () => void }) => clear())
      await pick('Luis Ríos')
      expect(within(toolbar()).getByRole('status')).toHaveTextContent('1 seleccionado')
      await userEvent.click(within(toolbar()).getByRole('button', { name: 'Hacer algo' }))
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
      expect(screen.getByRole('checkbox', { name: 'Seleccionar Luis Ríos' })).not.toBeChecked()
    })

    it('selects and clears everything that is seen from the box of the header', async () => {
      withActions()
      const all = screen.getByRole('checkbox', { name: 'Seleccionar todo lo que se ve' })
      await userEvent.click(all)
      expect(all).toBeChecked()
      expect(within(toolbar()).getByRole('status')).toHaveTextContent('4 seleccionados')

      await userEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar Ana Mora' }))
      expect(all).not.toBeChecked()
      expect((all as HTMLInputElement).indeterminate).toBe(true)

      await userEvent.click(all)
      expect(within(toolbar()).getByRole('status')).toHaveTextContent('4 seleccionados')
      await userEvent.click(all)
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    })

    it('clears the selection with its button', async () => {
      withActions()
      await pick('Ana Mora')
      await userEvent.click(screen.getByRole('button', { name: 'Quitar la selección' }))
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    })

    it('forgets the selection when the search changes, so that nobody acts on rows that are hidden', async () => {
      withActions()
      await pick('Ana Mora')
      await search('maria')
      await userEvent.click(screen.getByRole('button', { name: 'Quitar Todo: maria' }))
      expect(screen.getByRole('checkbox', { name: 'Seleccionar Ana Mora' })).not.toBeChecked()
      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument()
    })

    it('offers to select every row of the search when only a page is selected, and keeps it across pages', async () => {
      withActions({ pageSize: 2 })
      await userEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar todo lo que se ve' }))
      expect(within(toolbar()).getByRole('status')).toHaveTextContent('2 seleccionados')

      await userEvent.click(within(toolbar()).getByRole('button', { name: 'Seleccionar los 4' }))
      expect(within(toolbar()).getByRole('status')).toHaveTextContent('4 seleccionados')
      expect(within(toolbar()).queryByRole('button', { name: /Seleccionar los/ })).not.toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
      expect(screen.getByRole('checkbox', { name: 'Seleccionar Luis Ríos' })).toBeChecked()
    })

    it('selects only the rows of the groups that are open', async () => {
      withActions()
      await openGroups()
      await userEvent.click(screen.getByRole('checkbox', { name: 'Equipo' }))
      await userEvent.click(screen.getByRole('button', { name: 'Listo' }))
      const all = screen.getByRole('checkbox', { name: 'Seleccionar todo lo que se ve' })
      expect(all).toBeDisabled()

      await userEvent.click(screen.getByRole('button', { name: /^Equipo: Familias/ }))
      await userEvent.click(all)
      expect(within(toolbar()).getByRole('status')).toHaveTextContent('1 seleccionado')
    })
  })

  describe('with a place for the search', () => {
    it('puts the search and the "?" there, the buttons above the table, and keeps the title for screen readers only', async () => {
      const host = document.body.appendChild(document.createElement('div'))
      show({ title: 'Personas', help: 'Las personas de la escuela.', actions: <button type="button">Nuevo</button>, searchHost: host })
      expect(within(host).getByRole('search')).toBeInTheDocument()
      expect(within(host).getByRole('button', { name: 'Ayuda sobre esta pantalla' })).toBeInTheDocument()

      const create = screen.getByRole('button', { name: 'Nuevo' })
      expect(host).not.toContainElement(create)
      expect(create.compareDocumentPosition(screen.getByRole('table', { name: 'Personas' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(screen.getByRole('heading', { name: 'Personas', level: 1 })).toHaveClass('sr-only')

      await userEvent.type(within(host).getByRole('combobox', { name: 'Buscar' }), 'ana{Enter}')
      expect(bodyNames()).toHaveLength(1)
      host.remove()
    })

    it('opens the explanation to the left, because the "?" is at the right of the screen', async () => {
      const host = document.body.appendChild(document.createElement('div'))
      show({ help: 'Las personas de la escuela.', searchHost: host })
      await userEvent.click(within(host).getByRole('button', { name: 'Ayuda sobre esta pantalla' }))
      expect(screen.getByRole('note')).toHaveClass('right-0')
      host.remove()
    })

    it('waits, without search, while the place is not ready', () => {
      show({ searchHost: null })
      expect(screen.queryByRole('search')).not.toBeInTheDocument()
      expect(bodyNames()).toHaveLength(4)
    })
  })

  describe('a dense table', () => {
    it('has no counter when everything fits in one page', () => {
      show({ dense: true })
      expect(bodyNames()).toHaveLength(4)
      expect(screen.queryByText('1–4 de 4')).not.toBeInTheDocument()
    })

    it('keeps the counter and the pages when there are more rows than fit', () => {
      show({ dense: true, pageSize: 2 })
      expect(screen.getByText('1–2 de 4')).toBeInTheDocument()
    })
  })

  describe('the strip with the title', () => {
    it('puts the title, the search and the buttons in one strip, with the explanation behind a "?"', async () => {
      show({ title: 'Personas', help: 'Las personas de la escuela.', actions: <button type="button">Nuevo</button> })
      const strip = screen.getByRole('heading', { name: 'Personas', level: 1 }).closest('div')!.parentElement!
      expect(within(strip).getByRole('search')).toBeInTheDocument()
      expect(within(strip).getByRole('button', { name: 'Nuevo' })).toBeInTheDocument()
      expect(screen.queryByText('Las personas de la escuela.')).not.toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Ayuda sobre esta pantalla' }))
      expect(screen.getByRole('note')).toHaveTextContent('Las personas de la escuela.')
      await userEvent.keyboard('{Escape}')
      expect(screen.queryByRole('note')).not.toBeInTheDocument()
    })

    it('has no "?" without an explanation', () => {
      show({ title: 'Personas' })
      expect(screen.queryByRole('button', { name: 'Ayuda sobre esta pantalla' })).not.toBeInTheDocument()
    })
  })
})
