import { CUSTOM_MODULE } from '@mentorapredict/core/orm/viewEdit'
import { createViewRegistry } from '@mentorapredict/core/orm/viewRegistry'
import { describe, expect, it } from 'vitest'
import { changeText, opsText, reasonText, viewRows } from './viewsData'

describe('the views of the registry', () => {
  const registry = () =>
    createViewRegistry([
      { id: 'x.form', type: 'form', model: 'x.thing', title: 'X', lead: '', areas: { intro: [], left: [{ id: 'a', type: 'field', name: 'a' }], right: [], tabs: [] } },
      { id: 'x.list', type: 'list', model: 'x.thing', title: 'X', lead: '', columns: [], searchFields: [], groupBy: [] },
    ])

  it('says which modules changed a view (once each), how many changes the person made and how many were left out', () => {
    const views = registry()
    views.extend({ view: 'x.form', module: 'm', ops: [{ op: 'remove', target: 'a' }] })
    views.extend({ view: 'x.form', module: 'm', ops: [{ op: 'remove', target: 'nope' }] })
    views.extend({ view: 'x.form', module: 'n', priority: 1, ops: [] })
    views.extend({ view: 'x.form', module: CUSTOM_MODULE, priority: 1000, ops: [] })

    expect(viewRows(views)).toEqual([
      { id: 'x.form', kind: 'Formulario', model: 'x.thing', modules: ['n', 'm'], custom: 1, skipped: 1 },
      { id: 'x.list', kind: 'Lista', model: 'x.thing', modules: [], custom: 0, skipped: 0 },
    ])
  })
})

describe('the words for a change', () => {
  it('uses the name of a change or, without one, its operations', () => {
    const ops = [
      { op: 'remove', target: 'surname' },
      { op: 'modify', target: 'email', attrs: {} },
    ] as const
    expect(opsText(ops)).toBe('remove «surname», modify «email»')
    expect(opsText([])).toBe('Sin operaciones')
    expect(changeText({ name: ' Sin apellido ', ops: [...ops] })).toBe('Sin apellido')
    expect(changeText({ ops: [...ops] })).toBe('remove «surname», modify «email»')
  })

  it('tells in Spanish why a change did not apply, and leaves other reasons as they are', () => {
    expect(reasonText('there is nothing with the id "x"')).toBe('No hay ningún elemento con el id «x».')
    expect(reasonText('there is no area, tab or list called "y"')).toBe('No hay un área, pestaña o lista llamada «y».')
    expect(reasonText('otra razón')).toBe('otra razón')
  })
})
