import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import { appViews, customizations } from '@/views/ViewsContext'

afterEach(() => customizations.clear())

async function open() {
  const fake = createFakeApi()
  await renderSignedIn('/settings/views', { api: fake.api })
  await screen.findByRole('table', { name: 'Vistas de las pantallas' })
  return fake
}

describe('the views, in Configuración', () => {
  it('is an option of its own that asks the server for nothing, and each view opens its editor', async () => {
    const { fetcher } = await open()
    expect(screen.getByRole('heading', { level: 1, name: 'Vistas' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /^Vistas/ }).length).toBeGreaterThan(0)
    expect(screen.queryByText('Servidor simulado')).not.toBeInTheDocument()
    expect(screen.getByText('En desarrollo')).toBeInTheDocument()
    expect(screen.queryByText('Piezas que las vistas pueden usar')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'identity.user.form' })).toHaveAttribute('href', '/settings/views/identity.user.form')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('lists the views with their kind and model', async () => {
    await open()
    const table = screen.getByRole('table', { name: 'Vistas de las pantallas' })
    const form = within(table).getByText('identity.user.form').closest('tr')!
    expect(within(form).getByText('Formulario')).toBeInTheDocument()
    expect(within(form).getByText('identity.user')).toBeInTheDocument()
    const list = within(table).getByText('identity.user.list').closest('tr')!
    expect(within(list).getByText('Lista')).toBeInTheDocument()
    expect(within(list).getByText('Ninguno')).toBeInTheDocument()
  })

  it('says which module changed a view, how many changes the person made and how many did not apply', async () => {
    appViews.extend({
      view: 'identity.user.form',
      module: 'test-views',
      ops: [
        { op: 'remove', target: 'surname' },
        { op: 'remove', target: 'does-not-exist' },
      ],
    })
    customizations.add({ view: 'identity.user.form', name: 'Ocultar el correo', ops: [{ op: 'modify', target: 'email', attrs: { invisible: true } }] })
    try {
      await open()
      const form = within(screen.getByRole('table', { name: 'Vistas de las pantallas' })).getByText('identity.user.form').closest('tr')!
      expect(within(form).getByText('test-views')).toBeInTheDocument()
      // One change of the person and one that did not apply.
      expect(within(form).getAllByText('1')).toHaveLength(2)
    } finally {
      appViews.withdraw('test-views')
    }
  })
})
