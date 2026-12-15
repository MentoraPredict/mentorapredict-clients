import { defineModel } from '@mentorapredict/core/orm/model'
import type { ViewNode } from '@mentorapredict/core/orm/views'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FieldGroup } from '@/components/molecules/Field'
import { Tabs } from '@/components/molecules/Tabs'
import { FormFields, viewTabs, type ViewContext } from './FormFields'

const MODEL = defineModel({
  name: 'x.person',
  key: 'id',
  fields: {
    id: { type: 'char', label: 'Identificador', readonly: true },
    name: { type: 'char', label: 'Nombre', required: true },
    code: { type: 'char', label: 'Código', readonly: true },
    kind: { type: 'selection', label: 'Tipo', options: { A: 'Alfa', B: 'Beta' } },
    active: { type: 'boolean', label: 'Activo' },
  },
  operations: {},
})

const NODES: ViewNode[] = [
  { id: 'name', type: 'field', name: 'name' },
  { id: 'code', type: 'field', name: 'code', widget: 'mono' },
  { id: 'kind', type: 'field', name: 'kind' },
  { id: 'active', type: 'field', name: 'active', label: 'Vigente' },
  { id: 'hidden', type: 'field', name: 'id', invisible: true },
]

const ctx = (extra: Partial<ViewContext> = {}): ViewContext => ({
  fields: MODEL.fields,
  record: { id: '1', name: 'Ana', code: 'a-1', kind: 'B', active: true },
  idPrefix: 'p',
  ...extra,
})

const show = (nodes: ViewNode[] = NODES, extra: Partial<ViewContext> = {}) =>
  render(
    <FieldGroup>
      <FormFields nodes={nodes} {...ctx(extra)} />
    </FieldGroup>,
  )

describe('the fields of a view', () => {
  it('shows a label and a value for each field, with the text of the model, the widget and the type', () => {
    show()
    const term = (name: string) => screen.getByText(name, { selector: 'dt' })
    expect(term('Nombre').nextElementSibling).toHaveTextContent('Ana')
    expect(term('Código').nextElementSibling?.querySelector('.font-mono')).toHaveTextContent('a-1')
    // A selection shows the text of the option, a boolean says yes or no, and the view may rename a field.
    expect(term('Tipo').nextElementSibling).toHaveTextContent('Beta')
    expect(term('Vigente').nextElementSibling).toHaveTextContent('Sí')
    expect(screen.queryByText('Identificador')).not.toBeInTheDocument()
  })

  it('is text, not an input, unless the screen says that the person may change it', () => {
    show()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('is an input with its label for what the person may change, and tells the screen what is typed', async () => {
    const onChange = vi.fn()
    show(NODES, { editable: new Set(['name', 'kind']), onChange })
    await userEvent.type(screen.getByLabelText('Nombre'), 'x')
    expect(onChange).toHaveBeenLastCalledWith('name', 'Anax')
    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'A')
    expect(onChange).toHaveBeenLastCalledWith('kind', 'A')
  })

  it('never offers an input for a field that the model marks as read only, nor one that the view does', () => {
    show([{ id: 'code', type: 'field', name: 'code' }, { id: 'name', type: 'field', name: 'name', readonly: true }], { editable: new Set(['code', 'name']) })
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('shows the error of a field next to it and marks it', () => {
    show(NODES, { editable: new Set(['name']), errors: { name: 'Escriba el nombre.' } })
    const input = screen.getByLabelText('Nombre')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Escriba el nombre.')
  })

  it('says what the view says when a value is empty, or "Sin dato"', () => {
    show([{ id: 'code', type: 'field', name: 'code', empty: 'Sin código' }, { id: 'name', type: 'field', name: 'name' }], {
      record: { code: '', name: '' },
    })
    expect(screen.getByText('Sin código')).toBeInTheDocument()
    expect(screen.getByText('Sin dato')).toBeInTheDocument()
  })

  it('lets a module change how a field is shown, by the name of the widget', () => {
    show([{ id: 'name', type: 'field', name: 'name', widget: 'shout' }], { widgets: { shout: ({ value }) => <b>{String(value).toUpperCase()}</b> } })
    expect(screen.getByText('ANA')).toBeInTheDocument()
  })

  it('draws a widget node with the slot that the screen registered, and nothing when there is none', () => {
    show([{ id: 'w', type: 'widget', widget: 'mine' }, { id: 'w2', type: 'widget', widget: 'unknown' }], { slots: { mine: () => <p>Mi parte</p> } })
    expect(screen.getByText('Mi parte')).toBeInTheDocument()
  })
})

describe('the tabs of a view', () => {
  const tabs: ViewNode[] = [
    { id: 'one', type: 'tab', label: 'Uno', children: [{ id: 'w', type: 'widget', widget: 'mine' }] },
    { id: 'two', type: 'tab', label: 'Dos', children: [{ id: 'f1', type: 'field', name: 'name' }, { id: 'f2', type: 'field', name: 'kind' }, { id: 'w2', type: 'widget', widget: 'mine' }] },
    { id: 'three', type: 'tab', label: 'Tres', invisible: true, children: [] },
  ]

  it('has a tab for each visible one, with the id of its node, and draws what is inside', async () => {
    render(<Tabs label="Datos" tabs={viewTabs(tabs, ctx({ slots: { mine: () => <p>Mi parte</p> } }))} />)
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Uno', 'Dos'])
    expect(within(screen.getByRole('tabpanel', { name: 'Uno' })).getByText('Mi parte')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('tab', { name: 'Dos' }))
    const panel = screen.getByRole('tabpanel', { name: 'Dos' })
    // The fields that go together are in one group, which a field needs around it.
    expect(within(panel).getAllByRole('term')).toHaveLength(2)
    expect(within(panel).getByText('Mi parte')).toBeInTheDocument()
  })
})
