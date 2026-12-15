import type { HistoryEntry } from '@mentorapredict/core/history'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiContext } from '@/api/apiContext'
import { createFakeApi } from '@/test/fakeApi'
import { RecordHistory, type Recovery } from './RecordHistory'

const PATH = '/v1/keycloak-configuration/history'
const READ = `GET ${PATH}`
const ADD = `POST ${PATH}`

const ENTRIES: HistoryEntry[] = [
  { id: '2', at: '2026-02-01T10:00:00Z', authorId: 'a1111111', changes: [], note: '<b>Revisado</b>' },
  {
    id: '1',
    at: '2026-01-01T10:00:00Z',
    authorId: 'a1111111',
    authorName: 'adminmentorapredict',
    action: 'KEYCLOAK_SAVED',
    changes: [{ field: 'realm', before: 'uno', after: 'dos' }, { field: 'secret' }],
  },
]

function show(routes: Parameters<typeof createFakeApi>[0], recovery?: Recovery) {
  const fake = createFakeApi(routes)
  render(
    <ApiContext value={fake.api}>
      <RecordHistory path={PATH} recovery={recovery} />
    </ApiContext>,
  )
  return fake
}

describe('history and notes of a record', () => {
  it('shows who changed what, grouped by day, and a note as text', async () => {
    show({ [READ]: { status: 200, body: { entries: ENTRIES } } })
    // One list for each day.
    expect(await screen.findAllByRole('list')).toHaveLength(2)
    const [note, change] = screen.getAllByRole('listitem')

    // Without a name, the identifier of the author.
    expect(note).toHaveTextContent('a1111111')
    expect(note).toHaveTextContent('<b>Revisado</b>')
    expect(change).toHaveTextContent('adminmentorapredict')
    expect(change).toHaveTextContent('Guardó la configuración de Keycloak')
    expect(change).toHaveTextContent('Antes: uno')
    expect(change).toHaveTextContent('Ahora: dos')
    expect(change).toHaveTextContent('Secretocambiado')
  })

  it('goes after the record (below it, or beside it on a very wide screen), with no button to hide it', async () => {
    const fake = createFakeApi({ [READ]: { status: 200, body: { entries: ENTRIES } } })
    render(
      <ApiContext value={fake.api}>
        <RecordHistory path={PATH}>
          <p>La ficha</p>
        </RecordHistory>
      </ApiContext>,
    )
    const title = await screen.findByRole('heading', { name: /Historial y notas/ })
    expect(screen.getByText('La ficha').compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Plegar el historial|Mostrar el historial/ })).not.toBeInTheDocument()
  })

  it('names today and yesterday', async () => {
    const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString()
    const entries = [0, 1].map((ago) => ({ id: String(ago), at: day(ago), authorId: 'a', changes: [], note: 'x' }))
    show({ [READ]: { status: 200, body: { entries } } })
    expect(await screen.findByRole('heading', { name: 'Hoy' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Ayer' })).toBeInTheDocument()
  })

  it('filters changes and notes', async () => {
    show({ [READ]: { status: 200, body: { entries: ENTRIES } } })
    await userEvent.click(await screen.findByRole('button', { name: 'Notas' }))
    expect(screen.queryByText('Guardó la configuración de Keycloak')).not.toBeInTheDocument()
    expect(screen.getByText('<b>Revisado</b>')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Cambios' }))
    expect(screen.queryByText('<b>Revisado</b>')).not.toBeInTheDocument()
    expect(screen.getByText('Guardó la configuración de Keycloak')).toBeInTheDocument()
  })

  it('offers the earlier values of the fields that the view can take back', async () => {
    const apply = vi.fn()
    show({ [READ]: { status: 200, body: { entries: ENTRIES } } }, { fields: ['realm'], apply })
    await userEvent.click(await screen.findByRole('button', { name: 'Usar los valores anteriores' }))
    expect(apply).toHaveBeenCalledWith({ realm: 'uno' })
  })

  it('adds a note and reads the history again', async () => {
    const { sent } = show({
      [READ]: [{ status: 200, body: { entries: [] } }, { status: 200, body: { entries: ENTRIES } }],
      [ADD]: { status: 204 },
    })
    expect(await screen.findByText('Todavía no hay cambios ni notas.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Añadir nota' })).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Nota'), ' Cambio acordado ')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir nota' }))

    expect(await screen.findAllByRole('list')).toHaveLength(2)
    expect(screen.getByLabelText('Nota')).toHaveValue('')
    expect(sent(ADD)).toEqual([{ note: 'Cambio acordado' }])
  })

  it('keeps the note when it was not saved', async () => {
    show({ [READ]: { status: 200, body: { entries: [] } }, [ADD]: { status: 503 } })
    await userEvent.type(screen.getByLabelText('Nota'), 'Pendiente')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir nota' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se guardó la nota')
    expect(screen.getByLabelText('Nota')).toHaveValue('Pendiente')
  })
})
