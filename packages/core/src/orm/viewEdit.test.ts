import { describe, expect, it } from 'vitest'
import { USER_FORM_VIEW, USER_LIST_VIEW, USER_MODEL } from '../identity/userViews'
import {
  addFieldEdit,
  CUSTOM_MODULE,
  CUSTOM_PRIORITY,
  findItem,
  hideEdit,
  missingFields,
  moveEdit,
  outline,
  removeEdit,
  renameEdit,
  sampleRecord,
  styleEdit,
  widgetNames,
  type Edit,
} from './viewEdit'
import { createViewRegistry } from './viewRegistry'
import { createCustomizations, createMemoryViewStore } from './viewStore'
import { extendView, type FormView, type ListView, type View } from './views'

const labelOf = (name: string) => USER_MODEL.fields[name as keyof typeof USER_MODEL.fields]?.label ?? name
const rowsOf = (view: View) => outline(view, labelOf)
const row = (view: View, id: string) => {
  const found = rowsOf(view).find((candidate) => candidate.id === id)
  if (!found) throw new Error(id)
  return found
}
const apply = <V extends View>(view: V, ...edits: (Edit | undefined)[]): V =>
  extendView(view, edits.flatMap((edit) => (edit ? [{ module: 'test', ops: edit.ops }] : []))).view
const leftOf = (view: FormView) => view.areas.left.map((node) => node.id)

describe('the outline of a view', () => {
  it('lists a form in the order that it is drawn, with the content of a tab under the tab', () => {
    const rows = rowsOf(USER_FORM_VIEW)
    expect(rows.slice(0, 3).map(({ id, kind, area, label }) => [id, kind, area, label])).toEqual([
      ['firstName', 'field', 'left', 'Nombre'],
      ['secondName', 'field', 'left', 'Segundo nombre'],
      ['surname', 'field', 'left', 'Apellido'],
    ])
    expect(row(USER_FORM_VIEW, 'surname')).toMatchObject({ index: 2, count: 3, container: 'left', depth: 0, invisible: false })
    expect(row(USER_FORM_VIEW, 'roles')).toMatchObject({ kind: 'tab', area: 'tabs', label: 'Roles y permisos', depth: 0 })
    expect(row(USER_FORM_VIEW, 'roles-table')).toMatchObject({ kind: 'widget', container: 'roles', depth: 1, label: 'Pieza «user.roles»', index: 0, count: 2 })
  })

  it('lists the columns of a list, and uses the label of the column before the one of the field', () => {
    const view: ListView = { ...USER_LIST_VIEW, columns: [{ id: 'c', field: 'username', label: 'Cuenta' }, { id: 'd', field: 'email', invisible: true }] }
    expect(rowsOf(view).map(({ id, kind, label, invisible }) => [id, kind, label, invisible])).toEqual([
      ['c', 'column', 'Cuenta', false],
      ['d', 'column', 'Correo', true],
    ])
  })

  it('finds an element wherever it is', () => {
    expect(findItem(USER_FORM_VIEW, 'roles-table')).toMatchObject({ type: 'widget' })
    expect(findItem(USER_LIST_VIEW, 'email')).toMatchObject({ field: 'email' })
    expect(findItem(USER_FORM_VIEW, 'nope')).toBeUndefined()
  })
})

describe('the edits of a form', () => {
  it('hides, shows and renames an element without touching the base view', () => {
    const hidden = apply(USER_FORM_VIEW, hideEdit(USER_FORM_VIEW.id, row(USER_FORM_VIEW, 'surname'), true))
    expect(findItem(hidden, 'surname')).toMatchObject({ invisible: true })
    expect(row(hidden, 'surname').invisible).toBe(true)
    expect(findItem(USER_FORM_VIEW, 'surname')).not.toHaveProperty('invisible')

    const shown = apply(hidden, hideEdit(hidden.id, row(hidden, 'surname'), false))
    expect(findItem(shown, 'surname')).toMatchObject({ invisible: false })

    const renamed = apply(USER_FORM_VIEW, renameEdit(USER_FORM_VIEW.id, row(USER_FORM_VIEW, 'surname'), 'Apellidos'))
    expect(row(renamed, 'surname').label).toBe('Apellidos')
    expect(hideEdit('v', row(USER_FORM_VIEW, 'surname'), true).name).toBe('Ocultar «Apellido»')
    expect(renameEdit('v', row(USER_FORM_VIEW, 'surname'), 'Apellidos').name).toBe('Renombrar «Apellido» como «Apellidos»')
  })

  it('gives an element a style, or takes it away, and the outline says which one it has', () => {
    const styled = apply(USER_FORM_VIEW, styleEdit(USER_FORM_VIEW.id, row(USER_FORM_VIEW, 'surname'), 'bold danger'))
    expect(findItem(styled, 'surname')).toMatchObject({ class: 'bold danger' })
    expect(row(styled, 'surname').style).toBe('bold danger')
    expect(row(USER_FORM_VIEW, 'surname')).not.toHaveProperty('style')
    expect(styleEdit('v', row(USER_FORM_VIEW, 'surname'), 'bold').name).toBe('Dar estilo (bold) a «Apellido»')

    const plain = apply(styled, styleEdit(styled.id, row(styled, 'surname'), undefined))
    expect(row(plain, 'surname')).not.toHaveProperty('style')
    expect(styleEdit('v', row(styled, 'surname'), undefined).name).toBe('Quitar el estilo de «Apellido»')
  })

  it('removes an element', () => {
    const view = apply(USER_FORM_VIEW, removeEdit(USER_FORM_VIEW.id, row(USER_FORM_VIEW, 'secondName')))
    expect(leftOf(view)).toEqual(['firstName', 'surname'])
  })

  it('moves an element up or down among its neighbours, and does nothing at the ends', () => {
    const up = moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'surname', -1)
    expect(leftOf(apply(USER_FORM_VIEW, up))).toEqual(['firstName', 'surname', 'secondName'])
    const down = moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'firstName', 1)
    expect(leftOf(apply(USER_FORM_VIEW, down))).toEqual(['secondName', 'firstName', 'surname'])
    expect(moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'firstName', -1)).toBeUndefined()
    expect(moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'surname', 1)).toBeUndefined()
    expect(moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'nope', 1)).toBeUndefined()
    expect(up?.name).toBe('Subir «Apellido»')
  })

  it('moves a tab with everything that it holds, and the elements of a tab among themselves only', () => {
    const tab = apply(USER_FORM_VIEW, moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'sessions', -1))
    expect(tab.areas.tabs.map((node) => node.id)).toEqual(['sessions', 'roles'])
    expect(findItem(tab, 'roles-table')).toBeDefined()

    const inside = apply(USER_FORM_VIEW, moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'permissions-blocks', -1))
    const roles = inside.areas.tabs.find((node) => node.id === 'roles')
    expect(roles?.type === 'tab' && roles.children.map((child) => child.id)).toEqual(['permissions-blocks', 'roles-table'])
    expect(moveEdit(USER_FORM_VIEW, rowsOf(USER_FORM_VIEW), 'roles-table', -1)).toBeUndefined()
  })

  it('adds a field of the model to an area, never repeating an id, and offers only the fields that are not shown', () => {
    const missing = missingFields(USER_FORM_VIEW, USER_MODEL.fields).map((field) => field.name)
    expect(missing).toEqual(expect.arrayContaining(['picture', 'active', 'name']))
    expect(missing).not.toContain('surname')

    const once = apply(USER_FORM_VIEW, addFieldEdit(USER_FORM_VIEW, 'right', 'picture', 'Foto'))
    expect(once.areas.right.at(-1)).toEqual({ id: 'custom-picture', type: 'field', name: 'picture' })
    expect(missingFields(once, USER_MODEL.fields).map((field) => field.name)).not.toContain('picture')
    const twice = apply(once, addFieldEdit(once, 'left', 'picture', 'Foto'))
    expect(twice.areas.left.at(-1)?.id).toBe('custom-picture-2')
    expect(addFieldEdit(USER_FORM_VIEW, 'right', 'picture', 'Foto').name).toBe('Agregar «Foto»')

    const inTab = apply(USER_FORM_VIEW, addFieldEdit(USER_FORM_VIEW, 'sessions', 'active', 'Activo'))
    const sessions = inTab.areas.tabs.find((node) => node.id === 'sessions')
    expect(sessions?.type === 'tab' && sessions.children.map((child) => child.id)).toEqual(['sessions-panel', 'custom-active'])
  })
})

describe('the edits of a list', () => {
  it('hides, moves and adds columns', () => {
    const hidden = apply(USER_LIST_VIEW, hideEdit(USER_LIST_VIEW.id, row(USER_LIST_VIEW, 'email'), true))
    expect(hidden.columns.find((column) => column.id === 'email')?.invisible).toBe(true)

    const moved = apply(USER_LIST_VIEW, moveEdit(USER_LIST_VIEW, rowsOf(USER_LIST_VIEW), 'email', -1))
    expect(moved.columns.map((column) => column.id)).toEqual(['name', 'email', 'username', 'method'])

    const added = apply(USER_LIST_VIEW, addFieldEdit(USER_LIST_VIEW, 'ignored', 'active', 'Activo'))
    expect(added.columns.at(-1)).toEqual({ id: 'custom-active', field: 'active', sortable: true })
    expect(missingFields(USER_LIST_VIEW, USER_MODEL.fields).map((field) => field.name)).toContain('active')
  })
})

describe('the changes that a person makes', () => {
  const ids = () => {
    let n = 0
    return () => `id${(n += 1)}`
  }
  const setup = () => {
    const registry = createViewRegistry([USER_FORM_VIEW, USER_LIST_VIEW])
    const store = createMemoryViewStore()
    const customizations = createCustomizations(registry, store, ids())
    return { registry, store, customizations }
  }
  const hide = (id: string) => hideEdit(USER_FORM_VIEW.id, row(USER_FORM_VIEW, id), true)

  it('are applied after every other module, as the module "custom", and are kept in the store', () => {
    const { registry, store, customizations } = setup()
    registry.extend({ view: USER_FORM_VIEW.id, module: 'late-module', priority: 900, ops: [{ op: 'modify', target: 'surname', attrs: { label: 'Del módulo' } }] })
    const change = customizations.add({ ...hide('surname'), ops: [{ op: 'modify', target: 'surname', attrs: { label: 'Mío' } }] })

    expect(change).toMatchObject({ id: 'id1', module: CUSTOM_MODULE, priority: CUSTOM_PRIORITY, active: true })
    const label = (registry.form(USER_FORM_VIEW.id)?.view.areas.left.find((node) => node.id === 'surname') as { label?: string }).label
    expect(label).toBe('Mío')
    expect(store.load().changes).toHaveLength(1)
    expect(customizations.of(USER_FORM_VIEW.id)).toHaveLength(1)
    expect(customizations.of(USER_LIST_VIEW.id)).toHaveLength(0)
  })

  it('can be turned off and on, deleted, and reset for a whole view, and the other views are left alone', () => {
    const { registry, customizations } = setup()
    const first = customizations.add(hide('surname'))
    customizations.add(hide('email'))
    customizations.add(hideEdit(USER_LIST_VIEW.id, row(USER_LIST_VIEW, 'email'), true))
    const hiddenIds = () =>
      outline(registry.form(USER_FORM_VIEW.id)!.view, labelOf)
        .filter((candidate) => candidate.invisible)
        .map((candidate) => candidate.id)

    expect(hiddenIds()).toEqual(['surname', 'email'])
    customizations.setActive(first.id ?? '', false)
    expect(hiddenIds()).toEqual(['email'])
    expect(customizations.of(USER_FORM_VIEW.id).map((change) => change.active)).toEqual([false, true])
    customizations.setActive(first.id ?? '', true)
    expect(hiddenIds()).toEqual(['surname', 'email'])

    customizations.remove(first.id ?? '')
    expect(hiddenIds()).toEqual(['email'])
    customizations.reset(USER_FORM_VIEW.id)
    expect(hiddenIds()).toEqual([])
    expect(registry.list(USER_LIST_VIEW.id)?.view.columns.find((column) => column.id === 'email')?.invisible).toBe(true)
    customizations.clear()
    expect(registry.list(USER_LIST_VIEW.id)?.view.columns.find((column) => column.id === 'email')?.invisible).toBeUndefined()
  })

  it('are swapped for a whole view from the code tab, and keep the ones of other views', () => {
    const { customizations } = setup()
    customizations.add(hide('surname'))
    customizations.add(hideEdit(USER_LIST_VIEW.id, row(USER_LIST_VIEW, 'email'), true))
    customizations.replaceView(USER_FORM_VIEW.id, [{ view: USER_FORM_VIEW.id, name: 'Nuevo', ops: [], active: false }])
    expect(customizations.of(USER_FORM_VIEW.id)).toMatchObject([{ name: 'Nuevo', active: false }])
    expect(customizations.of(USER_LIST_VIEW.id)).toHaveLength(1)
  })

  it('come back when the application opens again, from the same store', () => {
    const { store, customizations } = setup()
    customizations.add(hide('surname'))
    const again = createViewRegistry([USER_FORM_VIEW])
    createCustomizations(again, store)
    expect(again.form(USER_FORM_VIEW.id)?.view.areas.left.find((node) => node.id === 'surname')).toMatchObject({ invisible: true })
  })

  it('are the only ones that a reset touches: the changes of other modules stay', () => {
    const { registry, customizations } = setup()
    registry.extend({ view: USER_FORM_VIEW.id, module: 'notes', ops: [{ op: 'remove', target: 'secondName' }] })
    customizations.add(hide('surname'))
    customizations.reset(USER_FORM_VIEW.id)
    expect(registry.form(USER_FORM_VIEW.id)?.view.areas.left.map((node) => node.id)).toEqual(['firstName', 'surname'])
  })
})

describe('what the preview needs', () => {
  it('names the widgets that a form uses, once each, and none for a list', () => {
    expect(widgetNames(USER_FORM_VIEW)).toEqual(['user.roles', 'user.permissions', 'user.sessions'])
    expect(widgetNames(USER_LIST_VIEW)).toEqual([])
  })

  it('invents a record from the fields of the model, with a value that each type can show', () => {
    const record = sampleRecord(USER_MODEL.fields, 2)
    expect(record.firstName).toBe('Nombre de ejemplo 2')
    expect(record.method).toBe('LOCAL')
    expect(record.active).toBe(false)
    expect(sampleRecord(USER_MODEL.fields).active).toBe(true)
  })
})
