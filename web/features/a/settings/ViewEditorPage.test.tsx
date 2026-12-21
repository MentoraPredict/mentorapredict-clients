import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import { appViews, customizations } from '@/views/ViewsContext'

const FORM = 'identity.user.form'
const CODE = 'Cambios de esta vista (XML)'

afterEach(() => customizations.clear())

async function open(viewId = FORM) {
  const fake = createFakeApi()
  await renderSignedIn(`/settings/views/${viewId}`, { api: fake.api })
  await screen.findByRole('tab', { name: 'Estructura' })
  return fake
}

const outline = () => screen.getByRole('table', { name: 'Elementos de la vista' })
/** The ids of the elements in the order that the outline lists them. */
const ids = () => within(outline()).getAllByRole('rowheader').map((cell) => cell.querySelector('code')?.textContent)
const goTo = (name: string) => userEvent.click(screen.getByRole('tab', { name }))
const strip = () => screen.getByRole('navigation', { name: 'Ruta de navegación' }).parentElement!
const code = () => screen.getByRole('textbox', { name: CODE }) as HTMLTextAreaElement
const HIDE_EMAIL = `<view id="${FORM}"><change name="Ocultar el correo"><modify target="email" invisible="true"/></change></view>`

/** "Guardar" in front of the breadcrumbs, and the confirmation of the window that compares the changes. */
async function save() {
  await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
  const dialog = await screen.findByRole('dialog', { name: 'Revise los cambios antes de guardar' })
  await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar los cambios' }))
}

describe('the editor of a view', () => {
  it('is the base sheet: what the view is and three tabs, the structure first', async () => {
    await open()
    expect(screen.getByRole('heading', { level: 1, name: 'Formulario «Usuario»' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Estructura', 'Vistas heredadas', 'Historial'])
    expect(screen.getByRole('tab', { name: 'Estructura', selected: true })).toBeInTheDocument()
    expect(screen.getByText('identity.user', { selector: 'span' })).toBeInTheDocument()
    // The elements in the order that they are drawn, and the code beside them: one place for the three ways to see the view.
    expect(ids().slice(0, 4)).toEqual(['firstName', 'secondName', 'surname', 'username'])
    expect(ids()).toEqual(expect.arrayContaining(['roles', 'roles-table', 'permissions-blocks', 'sessions']))
    expect(code().value).toBe(`<view id="${FORM}"/>`)
    expect(screen.getByRole('button', { name: 'Vista previa', pressed: false })).toBeInTheDocument()
  })

  it('has the fields of the form of a view of Odoo, and a notice that the base view is not edited', async () => {
    await open()
    for (const label of ['Nombre de la vista', 'Tipo de vista', 'Modelo', 'Secuencia', 'Activo', 'Modo de herencia', 'Cambiada por módulos', 'Cambios propios']) {
      // A name such as "Secuencia" may also be a field of the form that the view draws.
      expect(screen.getAllByText(label).length).toBeGreaterThan(0)
    }
    expect(screen.getByText('Vista base')).toBeInTheDocument()
    expect(screen.getByText('Ninguno')).toBeInTheDocument()
    expect(screen.getByText('No se recomienda editar la estructura de la vista base')).toBeInTheDocument()
    expect(screen.getByText('En desarrollo')).toBeInTheDocument()
  })

  it('says when there is no such view', async () => {
    const fake = createFakeApi()
    await renderSignedIn('/settings/views/nope', { api: fake.api })
    expect(await screen.findByText('Vista no encontrada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a las vistas' })).toHaveAttribute('href', '/settings/views')
  })

  it('keeps every change as a draft: the buttons appear in front of the breadcrumbs and nothing is saved until Guardar', async () => {
    await open()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Apellido»' }))

    expect(screen.getByText(/Cambio agregado: Ocultar «Apellido»\./)).toBeInTheDocument()
    expect(within(within(outline()).getByText('surname').closest('tr')!).getByText('Oculto')).toBeInTheDocument()
    expect(code().value).toContain('Ocultar «Apellido»')
    expect(within(strip()).getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
    expect(within(strip()).getByRole('button', { name: 'Descartar' })).toBeInTheDocument()
    expect(customizations.of(FORM)).toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar «Apellido»' }))
    expect(within(within(outline()).getByText('surname').closest('tr')!).getByText('Visible')).toBeInTheDocument()
    await save()
    // Two changes, one that cancels the other: the base view was never edited.
    expect(customizations.of(FORM)).toHaveLength(2)
    expect(screen.getByText('Se aplicaron 2 cambios')).toBeInTheDocument()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
  })

  it('throws the draft away with Descartar', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar «Segundo nombre»' }))
    expect(ids()).not.toContain('secondName')

    await userEvent.click(within(strip()).getByRole('button', { name: 'Descartar' }))
    expect(ids()).toContain('secondName')
    expect(code().value).toBe(`<view id="${FORM}"/>`)
    expect(customizations.of(FORM)).toHaveLength(0)
  })

  it('moves an element up or down, and cannot at the ends', async () => {
    await open()
    expect(screen.getByRole('button', { name: 'Subir «Nombre»' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar «Apellido»' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Subir «Apellido»' }))
    expect(ids().slice(0, 3)).toEqual(['firstName', 'surname', 'secondName'])
    await userEvent.click(screen.getByRole('button', { name: 'Bajar «Nombre»' }))
    expect(ids().slice(0, 3)).toEqual(['surname', 'firstName', 'secondName'])
  })

  it('renames an element in place', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Renombrar «Apellido»' }))
    const input = screen.getByRole('textbox', { name: 'Nuevo nombre de «Apellido»' })
    expect(input).toHaveFocus()
    await userEvent.clear(input)
    await userEvent.type(input, 'Apellidos')
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }))

    expect(screen.getByText(/Cambio agregado: Renombrar «Apellido» como «Apellidos»\./)).toBeInTheDocument()
    expect(within(outline()).getByText('Apellidos')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Nuevo nombre/ })).not.toBeInTheDocument()
  })

  it('does not rename when the name is left as it was, and the pieces of a module have no rename', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Renombrar «Apellido»' }))
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Renombrar «Apellido»' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('textbox', { name: /Nuevo nombre/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Renombrar «Pieza/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar «Pieza «user.roles»»' })).toBeInTheDocument()
  })

  it('adds a field of the model where the person says, and stops offering it', async () => {
    await open()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Campo a agregar' }), 'Foto')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Dónde' }), 'Columna derecha')
    await userEvent.click(screen.getByRole('button', { name: 'Agregar campo' }))

    expect(ids()).toContain('custom-picture')
    expect(within(outline()).getByText('custom-picture').closest('tr')).toHaveTextContent('Columna derecha')
    expect(within(screen.getByRole('combobox', { name: 'Campo a agregar' })).queryByRole('option', { name: 'Foto' })).not.toBeInTheDocument()
  })

  it('applies the XML that is written, says every mistake before saving anything, and shows what changes before applying', async () => {
    await open()
    fireEvent.change(code(), { target: { value: `<view id="${FORM}"><change><saltar target="a"/></change></view>` } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('«<saltar>» no es una operación')
    expect(screen.getByRole('alert')).toHaveTextContent('Línea 1')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(customizations.of(FORM)).toHaveLength(0)

    fireEvent.change(code(), { target: { value: HIDE_EMAIL } })
    // Writing again takes the old mistakes away.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Revise los cambios antes de guardar' })
    expect(within(dialog).getByRole('status')).toHaveTextContent('En rojo (se quita): 1. En verde (se agrega): 5.')
    expect(within(dialog).getByText('<modify target="email" invisible="true"/>')).toBeInTheDocument()
    // Nothing is applied until the person confirms.
    expect(customizations.of(FORM)).toHaveLength(0)

    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar los cambios' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Se aplicó 1 cambio')).toBeInTheDocument()
    expect(customizations.of(FORM)).toMatchObject([{ name: 'Ocultar el correo', active: true }])
    // What is applied is shown back, and the structure sees it.
    expect(code().value).toContain('name="Ocultar el correo"')
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mostrar «Correo»' })).toBeInTheDocument()
  })

  it('applies nothing when the person cancels the comparison', async () => {
    await open()
    fireEvent.change(code(), { target: { value: HIDE_EMAIL } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(customizations.of(FORM)).toHaveLength(0)
    expect(code().value).toBe(HIDE_EMAIL)

    await userEvent.click(within(strip()).getByRole('button', { name: 'Descartar' }))
    expect(code().value).toBe(`<view id="${FORM}"/>`)
    expect(within(strip()).queryByRole('button', { name: 'Descartar' })).not.toBeInTheDocument()
  })

  it('says that what was typed is the same as what is applied, even if it is written differently', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Correo»' }))
    await save()
    const applied = code().value
    fireEvent.change(code(), { target: { value: `<!-- un comentario -->\n${applied.replace('active="true"', "active='true'")}` } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/equivale a lo que ya está aplicado/)).toBeInTheDocument()
    expect(code().value).toBe(applied)
  })

  it('does not let a change be saved when it points at something that the view does not have, and says why', async () => {
    await open()
    fireEvent.change(code(), { target: { value: `<view id="${FORM}"><change name="Roto"><remove target="nope"/></change></view>` } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('No se guardó nada: corrija esto primero')
    expect(screen.getByRole('alert')).toHaveTextContent(/No hay ningún elemento con el id «nope»/)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(customizations.of(FORM)).toHaveLength(0)
  })

  it('turns the list off while the XML has mistakes, and brings it back when they are fixed or discarded', async () => {
    await open()
    fireEvent.change(code(), { target: { value: '<view' } })
    expect(screen.getByText('La lista no está disponible')).toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Elementos de la vista' })).not.toBeInTheDocument()

    fireEvent.change(code(), { target: { value: HIDE_EMAIL } })
    expect(screen.queryByText('La lista no está disponible')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mostrar «Correo»' })).toBeInTheDocument()

    fireEvent.change(code(), { target: { value: '<view' } })
    await userEvent.click(within(strip()).getByRole('button', { name: 'Descartar' }))
    expect(outline()).toBeInTheDocument()
  })

  it('gives an element a style from the structure, which shows in the XML and in the preview, and takes it away', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Estilo de «Apellido»' }))
    const form = screen.getByRole('form', { name: 'Estilo de «Apellido»' })
    expect(within(form).getByRole('checkbox', { name: 'Negrita' })).toHaveFocus()
    await userEvent.click(within(form).getByRole('checkbox', { name: 'Negrita' }))
    await userEvent.selectOptions(within(form).getByRole('combobox', { name: 'Color' }), 'Rojo')
    await userEvent.click(within(form).getByRole('button', { name: 'Aplicar estilo' }))

    expect(screen.getByText(/Cambio agregado: Dar estilo \(bold danger\) a «Apellido»\./)).toBeInTheDocument()
    expect(within(within(outline()).getByText('surname').closest('tr')!).getByText('bold danger')).toBeInTheDocument()
    expect(code().value).toContain('<modify target="surname" class="bold danger"/>')

    // The preview shows the draft, saved or not.
    await userEvent.click(screen.getByRole('button', { name: 'Vista previa' }))
    const sample = within(screen.getByRole('region', { name: 'Vista previa de la vista' })).getByText('Apellido de ejemplo 1')
    expect(sample.closest('[class*="text-danger"]')).not.toBeNull()
    expect(sample.closest('[class*="font-bold"]')).not.toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Vista previa' }))

    await userEvent.click(screen.getByRole('button', { name: 'Estilo de «Apellido»' }))
    const again = screen.getByRole('form', { name: 'Estilo de «Apellido»' })
    expect(within(again).getByRole('checkbox', { name: 'Negrita' })).toBeChecked()
    await userEvent.click(within(again).getByRole('checkbox', { name: 'Negrita' }))
    await userEvent.selectOptions(within(again).getByRole('combobox', { name: 'Color' }), 'Normal')
    await userEvent.click(within(again).getByRole('button', { name: 'Aplicar estilo' }))
    expect(screen.getByText(/Cambio agregado: Quitar el estilo de «Apellido»\./)).toBeInTheDocument()
    expect(within(within(outline()).getByText('surname').closest('tr')!).queryByText('bold danger')).not.toBeInTheDocument()
  })

  it('cancels the style of an element, and does not offer a style for a tab', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Estilo de «Apellido»' }))
    await userEvent.click(within(screen.getByRole('form', { name: 'Estilo de «Apellido»' })).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('form', { name: /Estilo de/ })).not.toBeInTheDocument()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Estilo de «Roles y permisos»' })).not.toBeInTheDocument()
  })

  it('previews the view with invented data in the same place, and goes back to editing with the same button', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Apellido»' }))
    const toggle = screen.getByRole('button', { name: 'Vista previa' })
    await userEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    const preview = screen.getByRole('region', { name: 'Vista previa de la vista' })
    expect(within(preview).getByText('Cuenta local')).toBeInTheDocument()
    expect(within(preview).getByRole('region', { name: 'Pestaña Roles y permisos' })).toBeInTheDocument()
    expect(within(preview).getByText('user.roles', { selector: 'code' })).toBeInTheDocument()
    // The hidden element is not drawn, and the draft is still waiting to be saved.
    expect(within(preview).queryByText('Apellido de ejemplo 1')).not.toBeInTheDocument()
    expect(screen.queryByRole('table', { name: 'Elementos de la vista' })).not.toBeInTheDocument()
    expect(within(strip()).getByRole('button', { name: 'Guardar' })).toBeInTheDocument()

    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(outline()).toBeInTheDocument()
    expect(code().value).toContain('Ocultar «Apellido»')
  })

  it('shows the last saved view in the preview while the XML has mistakes, and says so', async () => {
    await open()
    fireEvent.change(code(), { target: { value: '<view' } })
    await userEvent.click(screen.getByRole('button', { name: 'Vista previa' }))
    expect(screen.getByText('El XML tiene errores')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Vista previa de la vista' })).getByText('Apellido de ejemplo 1')).toBeInTheDocument()
  })

  it('lists the views that inherit from this one, one for each module, and the other views of the model', async () => {
    appViews.extend({ view: FORM, module: 'notes', priority: 200, ops: [{ op: 'modify', target: 'surname', attrs: { label: 'Apellidos' } }] })
    try {
      customizations.add({ view: FORM, name: 'Ocultar el correo', ops: [{ op: 'modify', target: 'email', attrs: { invisible: true } }] })
      await open()
      await goTo('Vistas heredadas')
      const rows = within(screen.getByRole('table', { name: 'Vistas heredadas' })).getAllByRole('row').slice(1)
      expect(rows).toHaveLength(2)
      expect(rows[0]).toHaveTextContent(`${FORM}.notes`)
      expect(rows[0]).toHaveTextContent('200')
      expect(rows[0]).toHaveTextContent('Activa')
      expect(rows[1]).toHaveTextContent(`${FORM}.custom`)
      expect(rows[1]).toHaveTextContent('Propio')
      expect(rows[1]).toHaveTextContent('1000')

      const others = screen.getByRole('list', { name: 'Otras vistas del modelo' })
      expect(within(others).getByRole('link', { name: 'identity.user.list' })).toHaveAttribute('href', '/settings/views/identity.user.list')
      expect(within(others).queryByText(FORM)).not.toBeInTheDocument()
    } finally {
      appViews.withdraw('notes')
    }
  })

  it('does not show the changes one by one, as a history: those are in the tab of the history', async () => {
    customizations.add({ view: FORM, name: 'Ocultar el correo', ops: [{ op: 'modify', target: 'email', attrs: { invisible: true } }] })
    await open()
    await goTo('Vistas heredadas')
    expect(screen.queryByRole('button', { name: /^Desactivar/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Eliminar/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Ocultar el correo')).not.toBeInTheDocument()
  })

  it('says that no view inherits from this one when nothing changes it', async () => {
    await open()
    await goTo('Vistas heredadas')
    expect(screen.getByText('Ninguna vista hereda de esta.')).toBeInTheDocument()
  })

  it('warns about a change of a module that points at something that the view does not have', async () => {
    appViews.extend({ view: FORM, module: 'broken', ops: [{ op: 'remove', target: 'nope' }] })
    try {
      await open()
      await goTo('Vistas heredadas')
      expect(screen.getByText('Hay cambios que no se aplicaron')).toBeInTheDocument()
      expect(screen.getByText(/No hay ningún elemento con el id «nope»/)).toBeInTheDocument()
    } finally {
      appViews.withdraw('broken')
    }
  })

  it('shows only the original and the current version before the first change', async () => {
    await open()
    await goTo('Historial')
    const rows = within(screen.getByRole('table', { name: 'Versiones de la vista' })).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Original')
    expect(rows[0]).toHaveTextContent('Igual a la actual')
    expect(rows[1]).toHaveTextContent('Actual')
    expect(rows[1]).toHaveTextContent('Aplicada ahora')
  })

  it('shows three versions, original, previous and current, compares the previous one in a window and goes back to it', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Correo»' }))
    await save()
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Apellido»' }))
    await save()
    expect(customizations.of(FORM)).toHaveLength(2)
    await goTo('Historial')

    const rows = () => within(screen.getByRole('table', { name: 'Versiones de la vista' })).getAllByRole('row').slice(1)
    expect(rows()).toHaveLength(3)
    expect(rows()[0]).toHaveTextContent('Original')
    expect(rows()[1]).toHaveTextContent('Anterior')
    expect(rows()[2]).toHaveTextContent('Actual')
    expect(rows()[2]).toHaveTextContent('Aplicada ahora')

    await userEvent.click(screen.getByRole('button', { name: 'Comparar la versión anterior' }))
    const dialog = await screen.findByRole('dialog', { name: 'Versión anterior' })
    expect(within(dialog).getByRole('status')).toHaveTextContent('En rojo (se quita):')
    expect(customizations.of(FORM)).toHaveLength(2)
    await userEvent.click(within(dialog).getByRole('button', { name: 'Volver a esta versión' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText(/Se volvió a la versión anterior/)).toBeInTheDocument()
    expect(customizations.of(FORM)).toHaveLength(1)
    // Going back is a change too: what was current is now the previous one, so it can be undone.
    expect(rows()).toHaveLength(3)
    expect(rows()[1]).toHaveTextContent('Anterior')
    await goTo('Estructura')
    expect(screen.getByRole('button', { name: 'Mostrar «Correo»' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ocultar «Apellido»' })).toBeInTheDocument()
  })

  it('goes back to the original version, which takes the changes of the person away', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Correo»' }))
    await save()
    await goTo('Historial')

    await userEvent.click(screen.getByRole('button', { name: 'Comparar la versión original' }))
    const dialog = await screen.findByRole('dialog', { name: 'Versión original' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Volver a esta versión' }))
    expect(screen.getByText('Se volvió a la versión original.')).toBeInTheDocument()
    expect(customizations.of(FORM)).toHaveLength(0)
  })

  it('asks before resetting the view, and the menu says when there is nothing to reset', async () => {
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Acciones' }))
    expect(screen.getByRole('menuitem', { name: /^Restablecer vista/ })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.keyboard('{Escape}')

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Correo»' }))
    await save()
    await userEvent.click(screen.getByRole('button', { name: 'Acciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restablecer vista' }))
    expect(screen.getByText('¿Restablecer la vista?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(customizations.of(FORM)).toHaveLength(1)

    await userEvent.click(screen.getByRole('button', { name: 'Acciones' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restablecer vista' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, restablecer' }))
    expect(customizations.of(FORM)).toHaveLength(0)
    expect(screen.queryByText('¿Restablecer la vista?')).not.toBeInTheDocument()
    expect(code().value).toBe(`<view id="${FORM}"/>`)
  })

  it('edits a list too: columns can be hidden and added', async () => {
    await open('identity.user.list')
    expect(screen.getByRole('heading', { level: 1, name: 'Lista «Usuarios»' })).toBeInTheDocument()
    expect(ids()).toEqual(['name', 'username', 'email', 'method'])
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar «Correo»' }))
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Campo a agregar' }), 'Activo')
    expect(screen.queryByRole('combobox', { name: 'Dónde' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Agregar campo' }))
    expect(ids()).toEqual(['name', 'username', 'email', 'method', 'custom-active'])
    await save()
    expect(customizations.of('identity.user.list')).toHaveLength(2)
  })
})
