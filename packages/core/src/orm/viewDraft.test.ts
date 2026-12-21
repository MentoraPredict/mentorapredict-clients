import { describe, expect, it } from 'vitest'
import { USER_FORM_VIEW } from '../identity/userViews'
import { draftOf } from './viewDraft'
import { changesToXml } from './viewXml'
import type { FormView, ViewOp } from './views'

const FORM = USER_FORM_VIEW
const text = (...ops: ViewOp[]) => changesToXml(FORM.id, [{ name: 'Cambio', ops }])
const leftIds = (view: FormView) => view.areas.left.map((node) => node.id)

describe('draftOf', () => {
  it('has the view as it is when the text has no changes', () => {
    const draft = draftOf(FORM, [], changesToXml(FORM.id, []))
    expect(draft).toMatchObject({ ok: true, changes: [], skipped: [] })
    if (draft.ok) expect(leftIds(draft.view)).toEqual(['firstName', 'secondName', 'surname'])
  })

  it('applies the changes of the text on top of the ones of the modules', () => {
    const modules = [{ module: 'notes', ops: [{ op: 'remove', target: 'surname' }] satisfies ViewOp[] }]
    const draft = draftOf(FORM, modules, text({ op: 'remove', target: 'secondName' }))
    expect(draft.ok && leftIds(draft.view as FormView)).toEqual(['firstName'])
  })

  it('does not apply what is turned off, in the modules or in the text', () => {
    const modules = [{ module: 'notes', active: false, ops: [{ op: 'remove', target: 'surname' }] satisfies ViewOp[] }]
    const off = changesToXml(FORM.id, [{ name: 'Apagado', active: false, ops: [{ op: 'remove', target: 'secondName' }] }])
    const draft = draftOf(FORM, modules, off)
    expect(draft.ok && leftIds(draft.view as FormView)).toEqual(['firstName', 'secondName', 'surname'])
  })

  it('says what is wrong with the text, with its line, and gives no view', () => {
    const draft = draftOf(FORM, [], `<view id="${FORM.id}"><change><saltar target="a"/></change></view>`)
    expect(draft.ok).toBe(false)
    if (!draft.ok) expect(draft.errors.join(' ')).toContain('Línea 1')
    expect(draftOf(FORM, [], '<view').ok).toBe(false)
  })

  it('reports the changes of the text that point at nothing, and not the ones of the modules', () => {
    const modules = [{ module: 'notes', ops: [{ op: 'remove', target: 'ghost-of-a-module' }] satisfies ViewOp[] }]
    const draft = draftOf(FORM, modules, text({ op: 'remove', target: 'ghost' }))
    expect(draft.ok && draft.skipped.map((item) => item.op)).toEqual([{ op: 'remove', target: 'ghost' }])
  })
})
