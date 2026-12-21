import { addDays, today } from '@mentorapredict/core/tenant/periods'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderSignedIn } from '@/test/renderSignedIn'
import { preparedApi, tenantApi } from '@/test/tenantApi'

const strip = () => screen.getByRole('navigation', { name: 'Ruta de navegación' }).parentElement!
const save = () => userEvent.click(within(strip()).getByRole('button', { name: 'Guardar' }))

const LOGO = 'data:image/png;base64,eA=='
const png = () => new File(['x'], 'logo.png', { type: 'image/png' })

describe('the logo of the institution', () => {
  it('is chosen from a file, seen before using it, and saved with "Guardar"', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar un logo' }))
    const dialog = screen.getByRole('dialog', { name: 'Logo de la institución' })
    expect(within(dialog).getByRole('button', { name: 'Usar este logo' })).toBeDisabled()
    await userEvent.upload(within(dialog).getByLabelText('Elegir un logo'), png())
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Usar este logo' })).toBeEnabled())
    await userEvent.click(within(dialog).getByRole('button', { name: 'Usar este logo' }))

    // It waits for "Guardar", as every other field of the sheet.
    expect(screen.getByRole('button', { name: 'Cambiar el logo' })).toBeInTheDocument()
    await save()
    expect(await screen.findByText('Datos guardados')).toBeInTheDocument()
    expect(document.querySelector(`img[src="${LOGO}"]`)).not.toBeNull()
    // The history says that the logo changed, without writing the image.
    expect(await screen.findByText('Logo')).toBeInTheDocument()
  })

  it('can be removed, and a file that is not an image is refused', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    await userEvent.click(await screen.findByRole('button', { name: 'Agregar un logo' }))
    let dialog = screen.getByRole('dialog', { name: 'Logo de la institución' })
    await userEvent.setup({ applyAccept: false }).upload(within(dialog).getByLabelText('Elegir un logo'), new File(['x'], 'a.pdf', { type: 'application/pdf' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Elija una imagen PNG, JPG o WebP.')
    await userEvent.upload(within(dialog).getByLabelText('Elegir un logo'), png())
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Usar este logo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar el logo' }))
    dialog = screen.getByRole('dialog', { name: 'Logo de la institución' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Quitar el logo' }))
    expect(screen.getByRole('button', { name: 'Agregar un logo' })).toBeInTheDocument()
  })
})

describe('data of the institution', () => {
  it('saves the AMIE in capital letters and then does not let it be removed', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    const amie = await screen.findByLabelText('Código AMIE')
    await userEvent.type(amie, '17h00001')
    await save()
    expect(await screen.findByText('Datos guardados')).toBeInTheDocument()
    expect(amie).toHaveValue('17H00001')
    await userEvent.clear(amie)
    await save()
    expect(amie).toHaveAccessibleDescription('El código ya registrado no se puede borrar.')
  })

  it('is the base sheet: "Guardar" and "Descartar" in front of the breadcrumbs only with changes, as wide as the page, and a history below', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    const name = await screen.findByLabelText('Nombre de la institución')
    expect(screen.getByRole('heading', { name: 'Datos de la institución' })).toBeInTheDocument()
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    // The card is as wide as the page: it has no maximum width of its own.
    expect(name.closest('[class*="max-w-2xl"]')).toBeNull()
    await userEvent.type(name, ' 2')
    expect(within(strip()).getByRole('button', { name: 'Guardar' })).toBeInTheDocument()
    await userEvent.click(within(strip()).getByRole('button', { name: 'Descartar' }))
    expect(name).toHaveValue('Unidad Educativa de Prueba')
    expect(within(strip()).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
    // The history of the institution, with the change of the demo.
    expect(await screen.findByText('Cambió los datos de la institución')).toBeInTheDocument()
  })

  it('puts the name beside the logo, with no text under it', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    const name = await screen.findByLabelText('Nombre de la institución')
    const logo = screen.getByRole('button', { name: 'Agregar un logo' })
    // The logo and the name share the first row of the sheet.
    expect(logo.parentElement?.parentElement).toContainElement(name)
    expect(screen.queryByText(/Se guarda con/)).not.toBeInTheDocument()
  })

  it('writes the change in the history after saving', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    await userEvent.type(await screen.findByLabelText('Distrito'), '17D01')
    await save()
    expect(await screen.findByText('Datos guardados')).toBeInTheDocument()
    expect(await screen.findAllByText('Cambió los datos de la institución')).toHaveLength(2)
  })

  it('says what is missing to register the institution, and when it gets registered', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    expect(await screen.findByText('Registro pendiente')).toBeInTheDocument()
    expect(screen.getByText(/complete: código AMIE, distrito\./)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Código AMIE'), '17h00001')
    await userEvent.type(screen.getByLabelText('Distrito'), '17D01')
    await save()
    expect(await screen.findByText('Datos guardados: la institución quedó registrada')).toBeInTheDocument()
    expect(screen.getByText('Institución registrada')).toBeInTheDocument()
    expect(screen.queryByText('Registro pendiente')).not.toBeInTheDocument()
  })

  it('saves the education model and the type of offer, and does not take a saved value back to undefined', async () => {
    await renderSignedIn('/settings', { api: tenantApi() })
    const model = await screen.findByLabelText('Modelo educativo')
    await userEvent.selectOptions(model, 'Intercultural bilingüe')
    await userEvent.selectOptions(screen.getByLabelText('Tipo de oferta'), 'Ordinaria')
    await save()
    expect(await screen.findByText('Datos guardados')).toBeInTheDocument()
    expect(within(model).queryByRole('option', { name: 'Sin definir' })).not.toBeInTheDocument()
    expect(within(screen.getByLabelText('Sostenimiento')).queryByRole('option', { name: 'Sin definir' })).not.toBeInTheDocument()
  })

  it('says when the service does not answer', async () => {
    await renderSignedIn('/settings')
    expect(await screen.findByText('Servicio no disponible')).toBeInTheDocument()
  })
})

describe('grading periods', () => {
  const later = addDays(today(), 30)

  it('shows the periods that rule, what is scheduled and the history', async () => {
    await renderSignedIn('/settings/periods', { api: tenantApi() })
    expect(await screen.findByRole('heading', { name: 'Vigente' })).toBeInTheDocument()
    expect(screen.getAllByText('3 periodos · Trimestral').length).toBeGreaterThan(0)
    expect(screen.getByText('No hay cambios programados.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Historial de versiones' })).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('Vigente')).toBeInTheDocument()
  })

  it('is not available to a teacher', async () => {
    await renderSignedIn('/settings/periods', { roles: ['DOC'], api: tenantApi() })
    expect(screen.queryByRole('heading', { name: 'Periodos de calificación' })).not.toBeInTheDocument()
  })

  it('programs a change, and a fiscal institution is asked for 3 periods', async () => {
    await renderSignedIn('/settings/periods', { api: tenantApi() })
    const count = await screen.findByLabelText('Número de periodos')
    await userEvent.type(count, '4')
    fireEvent.change(screen.getByLabelText('Rige desde'), { target: { value: later } })
    await userEvent.click(screen.getByRole('button', { name: 'Programar cambio' }))
    expect(await screen.findByText('Una institución fiscal ordinaria trabaja con 3 periodos.')).toBeInTheDocument()
    await userEvent.clear(count)
    await userEvent.type(count, '3')
    await userEvent.type(screen.getByLabelText('Documento de respaldo (opcional)'), 'Resolución 12')
    await userEvent.click(screen.getByRole('button', { name: 'Programar cambio' }))
    expect(await screen.findByText('Versión programada')).toBeInTheDocument()
    expect(await screen.findByText('Respaldo: Resolución 12')).toBeInTheDocument()
    expect(screen.queryByText('No hay cambios programados.')).not.toBeInTheDocument()
  })

  it('asks for a date after today and for the number of periods', async () => {
    await renderSignedIn('/settings/periods', { api: tenantApi() })
    await userEvent.click(await screen.findByRole('button', { name: 'Programar cambio' }))
    expect(screen.getByText('Escriba cuántos periodos tiene el año lectivo.')).toBeInTheDocument()
    expect(screen.getByText('Elija una fecha posterior a hoy.')).toBeInTheDocument()
  })

  it('archives a scheduled version and keeps it in the history', async () => {
    const api = await preparedApi(async (send) => {
      await send('PUT', '/v1/parameters/GRADING_PERIODS', { value: { count: 3, type: 'TRIMESTRAL' }, validFrom: later })
    })
    await renderSignedIn('/settings/periods', { api })
    await userEvent.click(await screen.findByRole('button', { name: /^Archivar la versión que empieza el/ }))
    expect(await screen.findByText(/^Versión archivada: la que empezaba el/)).toBeInTheDocument()
    expect(await screen.findByText('No hay cambios programados.')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('Archivada')).toBeInTheDocument()
  })

  it('warns of a scheduled version that no longer fits the institution', async () => {
    const api = await preparedApi(async (send) => {
      // It was a private institution with 4 periods, and then it became fiscal.
      await send('PATCH', '/v1/institution', { funding: 'PARTICULAR' })
      await send('PUT', '/v1/parameters/GRADING_PERIODS', { value: { count: 4, type: 'BIMESTRAL' }, validFrom: later })
      await send('PATCH', '/v1/institution', { funding: 'FISCAL' })
    })
    await renderSignedIn('/settings/periods', { api })
    expect(await screen.findByText(/ya no corresponde a la institución/)).toBeInTheDocument()
    expect(screen.getByText('· No corresponde')).toBeInTheDocument()
    expect(screen.getByText(/Tiene 4 periodos\. Una institución fiscal ordinaria trabaja con 3 periodos\./)).toBeInTheDocument()
  })

  it('asks to register the funding first, since the periods depend on it', async () => {
    await renderSignedIn('/settings/periods', { api: tenantApi({ hide: 'funding' }) })
    expect(await screen.findByText('Falta el sostenimiento de la institución')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Registrar el sostenimiento' })).toHaveAttribute('href', '/settings')
  })

  it('says with how many periods it was graded on a day, and when there was nothing yet', async () => {
    await renderSignedIn('/settings/periods', { api: tenantApi() })
    await userEvent.click(await screen.findByRole('button', { name: 'Consultar' }))
    expect(await screen.findByText(/regían 3 periodos · Trimestral/)).toBeInTheDocument()
    expect(screen.getByText(/y sigue vigente\./)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2019-01-01' } })
    await userEvent.click(screen.getByRole('button', { name: 'Consultar' }))
    expect(await screen.findByText('No había periodos definidos en esa fecha')).toBeInTheDocument()
  })

  it('says when the service does not answer', async () => {
    await renderSignedIn('/settings/periods')
    expect(await screen.findByText('Servicio no disponible')).toBeInTheDocument()
  })
})
