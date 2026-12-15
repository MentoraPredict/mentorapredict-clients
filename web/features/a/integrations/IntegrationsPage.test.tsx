import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { integrationsApi } from '@/test/integrationsApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const FIRST = '50000000-0000-4000-8000-000000000001'
const FAILING = '50000000-0000-4000-8000-000000000002'
const MODEL = '50000000-0000-4000-8000-000000000003'

const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1)

async function action(name: string) {
  await userEvent.click(screen.getByRole('button', { name: 'Acciones' }))
  await userEvent.click(await screen.findByRole('menuitem', { name }))
}

describe('the connections of the institution', () => {
  it('lists them with their kind, destination and state, and says that the service is not there yet', async () => {
    await renderSignedIn('/integrations', { api: integrationsApi() })
    await screen.findByRole('table', { name: 'Conexiones de la institución' })
    expect(rows()).toHaveLength(3)
    expect(rows()[0]).toHaveTextContent('n8n de la institución')
    expect(rows()[0]).toHaveTextContent('https://n8n.example.org')
    expect(rows()[0]).toHaveTextContent('Conectada')
    expect(rows()[1]).toHaveTextContent('Con fallas')
    expect(rows()[2]).toHaveTextContent('Modelo de IA')
    expect(rows()[2]).toHaveTextContent('claude-sonnet-5-5')
    expect(rows()[2]).toHaveTextContent('Apagada')
    expect(screen.getByText('En desarrollo')).toBeInTheDocument()
    expect(within(rows()[0]!).getByRole('link')).toHaveAttribute('href', `/integrations/${FIRST}`)
    expect(screen.getByRole('link', { name: 'Nueva conexión' })).toHaveAttribute('href', '/integrations/new')
  })

  it('shows the failure of the service, with a way to try again', async () => {
    const failing = { send: () => Promise.resolve({ ok: false as const, failure: 'unavailable' as const, body: null }) }
    await renderSignedIn('/integrations', { api: failing })
    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})

describe('a new connection', () => {
  it('asks for what the provider needs, and for nothing else', async () => {
    await renderSignedIn('/integrations/new', { api: integrationsApi() })
    expect(await screen.findByLabelText('Dirección')).toBeInTheDocument()
    expect(screen.getByLabelText('Clave de la API de n8n')).toHaveAttribute('type', 'password')
    expect(screen.queryByLabelText('Modelo')).not.toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Tipo'), 'AI_MODEL')
    expect(screen.getByLabelText('Proveedor')).toHaveValue('ANTHROPIC')
    expect(screen.getByLabelText('Modelo')).toBeInTheDocument()
    // Anthropic has its own address.
    expect(screen.queryByLabelText('Dirección')).not.toBeInTheDocument()

    await userEvent.selectOptions(screen.getByLabelText('Proveedor'), 'OLLAMA')
    expect(screen.getByLabelText('Dirección')).toBeInTheDocument()
    // A server of the institution needs no key.
    expect(screen.queryByLabelText('Clave')).not.toBeInTheDocument()
  })

  it('says what is missing before sending anything', async () => {
    await renderSignedIn('/integrations/new', { api: integrationsApi() })
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Escriba el nombre de la conexión.')).toBeInTheDocument()
    expect(screen.getByText('Escriba la dirección.')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Dirección'), 'http://inseguro.example.org')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('La dirección debe empezar con https:// (o http://localhost).')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Conexión “Flujos” creada' })).not.toBeInTheDocument()
  })

  it('creates it off and untested, and opens it', async () => {
    await renderSignedIn('/integrations/new', { api: integrationsApi() })
    await userEvent.type(await screen.findByLabelText('Nombre'), 'Flujos')
    await userEvent.type(screen.getByLabelText('Dirección'), 'https://flujos.example.org')
    await userEvent.type(screen.getByLabelText('Clave de la API de n8n'), 'secreta')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Conexión “Flujos” creada')).toBeInTheDocument()
    expect(screen.getByLabelText('Dirección')).toHaveValue('https://flujos.example.org')
    // The key that was typed is never shown again.
    expect(screen.getByLabelText('Clave de la API de n8n')).toHaveValue('')
    expect(screen.getByPlaceholderText('Hay una clave guardada')).toBeInTheDocument()
    expect(screen.getByText('Apagada')).toBeInTheDocument()
    expect(screen.getByText('Sin probar', { selector: 'span' })).toBeInTheDocument()
  })

  it('says that the name is taken', async () => {
    await renderSignedIn('/integrations/new', { api: integrationsApi() })
    await userEvent.type(await screen.findByLabelText('Nombre'), 'n8n de la institución')
    await userEvent.type(screen.getByLabelText('Dirección'), 'https://otro.example.org')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Ya hay una conexión con ese nombre')).toBeInTheDocument()
  })
})

describe('one connection', () => {
  it('shows its data and never its key', async () => {
    await renderSignedIn(`/integrations/${MODEL}`, { api: integrationsApi() })
    expect(await screen.findByRole('heading', { name: 'Resumen de alertas' })).toBeInTheDocument()
    expect(screen.getByLabelText('Modelo')).toHaveValue('claude-sonnet-5-5')
    expect(screen.getByLabelText('Clave de la API')).toHaveValue('')
    expect(screen.getByPlaceholderText('Hay una clave guardada')).toBeInTheDocument()
    expect(screen.getByText('Anthropic (Claude)')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Envíos' })).toBeInTheDocument()
  })

  it('tests the connection and says that it works', async () => {
    await renderSignedIn(`/integrations/${FIRST}`, { api: integrationsApi() })
    await screen.findByRole('heading', { name: 'n8n de la institución' })
    await action('Probar la conexión')
    expect(await screen.findByText('La conexión funciona')).toBeInTheDocument()
    expect(screen.getByText(/Respondió correctamente\. Tardó \d+ ms\./)).toBeInTheDocument()
  })

  it('tests one that fails, and works once the address is corrected', async () => {
    await renderSignedIn(`/integrations/${FAILING}`, { api: integrationsApi() })
    await screen.findByRole('heading', { name: 'Envío de comunicados' })
    await action('Probar la conexión')
    expect(await screen.findByText('La conexión falló')).toBeInTheDocument()
    expect(screen.getByText(/No se pudo llegar a la dirección/, { selector: 'p' })).toBeInTheDocument()

    const address = screen.getByLabelText('Dirección')
    fireEvent.change(address, { target: { value: 'https://envios.example.org' } })
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Cambios guardados')).toBeInTheDocument()
    // Changing the address asks for a new test.
    expect(screen.getByText('Sin probar', { selector: 'span' })).toBeInTheDocument()

    await action('Probar la conexión')
    expect(await screen.findByText('La conexión funciona')).toBeInTheDocument()
  })

  it('turns it on and off from the actions', async () => {
    await renderSignedIn(`/integrations/${MODEL}`, { api: integrationsApi() })
    await screen.findByRole('heading', { name: 'Resumen de alertas' })
    await action('Encender')
    await waitFor(() => expect(screen.getByText('Activa')).toBeInTheDocument())
    await action('Apagar')
    await waitFor(() => expect(screen.getByText('Apagada')).toBeInTheDocument())
  })

  it('does not let a change be lost to a test: it asks to save or discard first', async () => {
    await renderSignedIn(`/integrations/${FIRST}`, { api: integrationsApi() })
    await screen.findByRole('heading', { name: 'n8n de la institución' })
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Otro nombre' } })
    await userEvent.click(screen.getByRole('button', { name: 'Acciones' }))
    expect(await screen.findByRole('menuitem', { name: /Probar la conexión/ })).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(screen.getByLabelText('Nombre')).toHaveValue('n8n de la institución')
  })

  it('says when there is no such connection', async () => {
    await renderSignedIn('/integrations/no-existe', { api: integrationsApi() })
    expect(await screen.findByText('Conexión no encontrada')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a las conexiones' })).toHaveAttribute('href', '/integrations')
  })
})

describe('the deliveries', () => {
  it('lists them newest first with "Cargar más envíos" for the rest', async () => {
    await renderSignedIn('/integrations/deliveries', { api: integrationsApi() })
    await screen.findByRole('table', { name: 'Envíos de las conexiones' })
    expect(rows()).toHaveLength(25)
    await userEvent.click(screen.getByRole('button', { name: 'Cargar más envíos' }))
    await waitFor(() => expect(rows()).toHaveLength(30))
    expect(screen.queryByRole('button', { name: 'Cargar más envíos' })).not.toBeInTheDocument()
  })

  it('can be filtered by connection and by state, and says which connection each one went through', async () => {
    await renderSignedIn('/integrations/deliveries', { api: integrationsApi() })
    await screen.findByRole('table', { name: 'Envíos de las conexiones' })
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'FAILED')
    await waitFor(() => expect(rows()).toHaveLength(6))
    for (const row of rows()) {
      expect(row).toHaveTextContent('Envío de comunicados')
      expect(row).toHaveTextContent('Falló')
    }
    await userEvent.selectOptions(screen.getByLabelText('Conexión'), MODEL)
    expect(await screen.findByText('Todavía no se envió nada.')).toBeInTheDocument()
  })
})
