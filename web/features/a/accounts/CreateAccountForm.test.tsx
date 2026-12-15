import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const PERSON = '11111111-2222-4333-8444-555555555555'
const ACCOUNT = '99999999-8888-4777-8666-555555555555'
const ROUTE = 'POST /v1/accounts'

async function openAndFill() {
  await userEvent.type(await screen.findByLabelText('Identificador de la persona'), PERSON)
  await userEvent.type(screen.getByLabelText('Correo electrónico'), 'persona@example.test')
}

const submit = () => userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

describe('create account', () => {
  it('sends only the person and the email, and does not claim that the email was sent', async () => {
    const { api, sent } = createFakeApi({ [ROUTE]: { status: 201, body: { accountId: ACCOUNT } } })
    await renderSignedIn('/users/new?type=email', { api })
    await openAndFill()
    await submit()

    expect(await screen.findByText('Cuenta creada')).toBeInTheDocument()
    expect(screen.getByText(ACCOUNT)).toBeInTheDocument()
    expect(screen.getByText(/no confirma que el correo se haya enviado/)).toBeInTheDocument()
    expect(sent(ROUTE)).toEqual([{ personId: PERSON, email: 'persona@example.test' }])
  })

  it('can be filled with the keyboard and sent with Enter on Guardar', async () => {
    const { api, sent } = createFakeApi({ [ROUTE]: { status: 201, body: { accountId: ACCOUNT } } })
    await renderSignedIn('/users/new?type=email', { api })
    const person = await screen.findByLabelText('Identificador de la persona')

    person.focus()
    await userEvent.keyboard(PERSON)
    await userEvent.tab()
    await userEvent.keyboard('persona@example.test')
    // "Guardar" is in front of the breadcrumbs, outside the form, so the keyboard goes to it.
    screen.getByRole('button', { name: 'Guardar' }).focus()
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByText('Cuenta creada')).toBeInTheDocument()
    expect(sent(ROUTE)).toHaveLength(1)
  })

  it('distinguishes an account that already existed', async () => {
    const { api } = createFakeApi({ [ROUTE]: { status: 200, body: { accountId: ACCOUNT } } })
    await renderSignedIn('/users/new?type=email', { api })
    await openAndFill()
    await submit()
    expect(await screen.findByText('La cuenta ya existía')).toBeInTheDocument()
  })

  it.each([
    [400, 'Datos inválidos'],
    [401, 'La sesión no es válida'],
    [403, 'No tiene permiso'],
    [404, 'Persona no encontrada'],
    [409, 'Conflicto con una cuenta existente'],
    [503, 'Servicio no disponible'],
  ])('explains the answer %i', async (status, title) => {
    const { api } = createFakeApi({ [ROUTE]: { status } })
    await renderSignedIn('/users/new?type=email', { api })
    await openAndFill()
    await submit()
    expect(await screen.findByRole('alert')).toHaveTextContent(title)
  })

  it('repeats the same request after the service was unavailable', async () => {
    const { api, sent } = createFakeApi({ [ROUTE]: ['network-error', { status: 201, body: { accountId: ACCOUNT } }] })
    await renderSignedIn('/users/new?type=email', { api })
    await openAndFill()
    await submit()
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar la misma solicitud' }))

    expect(await screen.findByText('Cuenta creada')).toBeInTheDocument()
    const requests = sent(ROUTE)
    expect(requests).toHaveLength(2)
    expect(requests[1]).toEqual(requests[0])
  })

  it('does not send invalid data', async () => {
    const { api, fetcher } = createFakeApi()
    await renderSignedIn('/users/new?type=email', { api })
    await userEvent.type(await screen.findByLabelText('Identificador de la persona'), '123')
    await submit()

    expect(screen.getByText('Escriba un identificador con el formato UUID.')).toBeInTheDocument()
    expect(screen.getByLabelText('Identificador de la persona')).toHaveFocus()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('is only for the administrator', async () => {
    const { api, fetcher } = createFakeApi()
    await renderSignedIn('/users/new?type=email', { roles: ['DOC'], api })
    expect(await screen.findByRole('heading', { name: 'No tiene permiso para esta sección' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Identificador de la persona')).not.toBeInTheDocument()
    expect(fetcher).not.toHaveBeenCalled()
  })
})
