import { describe, expect, it } from 'vitest'
import { USER_FORM_VIEW, USER_LIST_VIEW } from '../identity/userViews'
import type { Edit } from './viewEdit'
import { changesToXml, countChanges, parseChangesXml } from './viewXml'
import { extendView, type View } from './views'

const FORM = USER_FORM_VIEW.id
const LIST = USER_LIST_VIEW.id

const refusal = (text: string, view: View = USER_FORM_VIEW) => {
  const parsed = parseChangesXml(text, view)
  expect(parsed.ok).toBe(false)
  return parsed.ok ? '' : parsed.errors.join('\n')
}

describe('writing the changes of a view as XML', () => {
  it('writes each change with its name, whether it is on, and its operations', () => {
    const xml = changesToXml(FORM, [
      { name: 'Sin apellido', ops: [{ op: 'remove', target: 'surname' }] },
      { name: 'Resaltar el correo', active: false, ops: [{ op: 'modify', target: 'email', attrs: { class: 'bold danger', invisible: false } }] },
    ])
    expect(xml).toBe(
      [
        `<view id="${FORM}">`,
        '  <change name="Sin apellido" active="true">',
        '    <remove target="surname"/>',
        '  </change>',
        '  <change name="Resaltar el correo" active="false">',
        '    <modify target="email" class="bold danger" invisible="false"/>',
        '  </change>',
        '</view>',
      ].join('\n'),
    )
  })

  it('writes a view without changes as one empty element', () => {
    expect(changesToXml(FORM, [])).toBe(`<view id="${FORM}"/>`)
    expect(parseChangesXml(changesToXml(FORM, []), USER_FORM_VIEW)).toEqual({ ok: true, changes: [] })
  })
})

describe('counting the changes of a text', () => {
  it('counts the changes, and gives 0 for an empty view or for a text that cannot be read', () => {
    const two = changesToXml(FORM, [{ name: 'a', ops: [] }, { name: 'b', ops: [] }])
    expect(countChanges(two)).toBe(2)
    expect(countChanges(changesToXml(FORM, []))).toBe(0)
    expect(countChanges('<view')).toBe(0)
  })
})

describe('reading the changes of a view from XML', () => {
  it('gives back what it wrote, for every kind of operation and element of a form', () => {
    const edits: Edit[] = [
      {
        view: FORM,
        name: 'Todo a la vez',
        active: true,
        ops: [
          { op: 'append', target: 'left', items: [{ id: 'a', type: 'field', name: 'email', label: 'Correo', readonly: true, class: 'muted small' }] },
          {
            op: 'after',
            target: 'surname',
            items: [{ id: 'w', type: 'widget', widget: 'x.y', invisible: false, props: { count: 3, on: true, title: 'Hola & «adiós»', tags: ['a', 'b'] } }],
          },
          { op: 'append', target: 'tabs', items: [{ id: 't', type: 'tab', label: 'Extra', children: [{ id: 'c', type: 'field', name: 'email', invisible: false }] }] },
          { op: 'modify', target: 'surname', attrs: { label: 'Apellidos', invisible: true, class: 'bold' } },
          { op: 'replace', target: 'secondName', items: [{ id: 's', type: 'field', name: 'secondName', empty: 'Sin dato' }] },
          { op: 'before', target: 'firstName', items: [{ id: 'b', type: 'field', name: 'email' }] },
          { op: 'prepend', target: 'right', items: [{ id: 'p', type: 'field', name: 'email' }] },
          { op: 'remove', target: 'x' },
        ],
      },
      { view: FORM, name: 'Apagado', active: false, ops: [] },
    ]
    expect(parseChangesXml(changesToXml(FORM, edits), USER_FORM_VIEW)).toEqual({ ok: true, changes: edits })
  })

  it('gives back the columns of a list', () => {
    const edits: Edit[] = [
      {
        view: LIST,
        name: 'Una columna',
        active: true,
        ops: [
          { op: 'append', target: 'columns', items: [{ id: 'x', field: 'active', label: 'Vigente', widget: 'badge', sortable: true, invisible: false, class: 'bold' }] },
          { op: 'modify', target: 'email', attrs: { sortable: false } },
        ],
      },
    ]
    expect(parseChangesXml(changesToXml(LIST, edits), USER_LIST_VIEW)).toEqual({ ok: true, changes: edits })
  })

  it('gives each change a name when it has none, and treats a change as on unless it says false', () => {
    const parsed = parseChangesXml(`<view><change><remove target="surname"/></change><change name="  " active="false"/></view>`, USER_FORM_VIEW)
    expect(parsed).toMatchObject({
      ok: true,
      changes: [
        { view: FORM, name: 'Cambio 1', active: true },
        { view: FORM, name: 'Cambio 2', active: false, ops: [] },
      ],
    })
  })

  it('accepts comments and the declaration, and what it reads can be applied to the view', () => {
    const parsed = parseChangesXml(
      `<?xml version="1.0"?>
<view id="${FORM}">
  <!-- hide the surname -->
  <change name="Sin apellido"><modify target="surname" invisible="true" class="muted"/></change>
</view>`,
      USER_FORM_VIEW,
    )
    if (!parsed.ok) throw new Error(parsed.errors.join())
    const { view } = extendView(USER_FORM_VIEW, parsed.changes.map((change) => ({ module: 'test', ops: change.ops })))
    expect(view.areas.left.find((node) => node.id === 'surname')).toMatchObject({ invisible: true, class: 'muted' })
  })

  it.each([
    ['<view', 'Línea 1'],
    ['<change/>', 'la etiqueta principal debe ser «<view>»'],
    ['<view id="otra"/>', 'este texto es de la vista «otra»'],
    ['<view color="x"/>', '«color» no es un atributo de «<view>»'],
    ['<view><x/></view>', 'solo puede haber «<change>», no «<x>»'],
    ['<view><change active="quizá"/></view>', '«active» debe ser true o false'],
    ['<view><change nombre="x"/></view>', '«nombre» no es un atributo de «<change>»'],
    ['<view><change><saltar target="a"/></change></view>', '«<saltar>» no es una operación'],
    ['<view><change><remove/></change></view>', '«<remove>» necesita «target»'],
    ['<view><change><remove target="a"><field id="b" name="c"/></remove></change></view>', '«<remove>» no lleva nada dentro'],
    ['<view><change><modify target="a"/></change></view>', 'necesita al menos un atributo'],
    ['<view><change><modify target="a" invisible="si"/></change></view>', '«invisible» debe ser true o false, no «si»'],
    ['<view><change><modify target="a" class="grande rojo"/></change></view>', '«grande, rojo» no son estilos'],
    ['<view><change><modify target="a" class="rojo"/></change></view>', '«rojo» no es un estilo'],
    ['<view><change><modify target="a" id="b"/></change></view>', '«id» no es un atributo de «<modify>»'],
    ['<view><change><modify target="a" label="x"><field id="b" name="c"/></modify></change></view>', 'los cambios van como atributos'],
    ['<view><change><append target="left"/></change></view>', 'necesita al menos un elemento'],
    ['<view><change><append/></change></view>', '«<append>» necesita «target»'],
    ['<view><change><append target="left"><field id="a"/></append></change></view>', '«<field>» necesita el atributo «name»'],
    ['<view><change><append target="left"><field name="a"/></append></change></view>', '«<field>» necesita el atributo «id»'],
    ['<view><change><append target="left"><field id="a" name="x" color="red"/></append></change></view>', '«color» no es un atributo de «<field>»'],
    ['<view><change><append target="left"><field id="a" name="x" readonly="no"/></append></change></view>', '«readonly» debe ser true o false'],
    ['<view><change><append target="left"><field id="a" name="x" class="gordo"/></append></change></view>', '«gordo» no es un estilo'],
    ['<view><change><append target="left"><column id="a" field="x"/></append></change></view>', '«<column>» no puede ir en un formulario'],
    ['<view><change><append target="left"><field id="a" name="x"><field id="b" name="y"/></field></append></change></view>', '«<field>» no puede tener «<field>» dentro'],
    ['<view><change><append target="left"><widget id="a" widget="x"><prop value="1"/></widget></append></change></view>', '«<prop>» necesita el atributo «name»'],
    ['<view><change><append target="left"><widget id="a" widget="x"><prop name="n" value="x" type="number"/></widget></append></change></view>', '«x» no es un número'],
    ['<view><change><append target="left"><widget id="a" widget="x"><prop name="n" value="x" type="boolean"/></widget></append></change></view>', '«x» debe ser true o false'],
    ['<view><change><append target="left"><widget id="a" widget="x"><prop name="n" value="{" type="json"/></widget></append></change></view>', '«{» no es JSON válido'],
    ['<view><change><append target="left"><widget id="a" widget="x"><prop name="n" value="x" type="fecha"/></widget></append></change></view>', '«type» debe ser string, number, boolean o json'],
  ])('refuses %j and says why', (text, message) => {
    expect(refusal(text)).toContain(message)
  })

  it('wants columns in a list, and fields, pieces and tabs in a form', () => {
    expect(refusal(`<view><change><append target="columns"><field id="x" name="active"/></append></change></view>`, USER_LIST_VIEW)).toContain(
      '«<field>» no puede ir en una lista',
    )
    expect(refusal(`<view><change><append target="columns"><column id="x"/></append></change></view>`, USER_LIST_VIEW)).toContain('necesita el atributo «field»')
  })

  it('says the line of every mistake, and reports all of them at once', () => {
    const text = [
      `<view id="${FORM}">`,
      '  <change>',
      '    <remove/>',
      '    <modify target="a" invisible="si"/>',
      '  </change>',
      '</view>',
    ].join('\n')
    const message = refusal(text)
    expect(message).toContain('Línea 3: «<remove>» necesita «target»')
    expect(message).toContain('Línea 4: «invisible» debe ser true o false')
  })
})
