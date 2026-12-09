import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

const USER = '99999999-8888-4777-8666-555555555555'
const ROUTE = `POST /v1/users/${USER}/session-revocations`
const revoked = { status: 200, body: { userId: USER, revokedAt: '2026-12-02T15:00:00Z' } }

async function review(replies: Parameters<typeof createFakeApi>[0] = {}) {
  const fake = createFakeApi(replies)
  await renderSignedIn('/usuarios/sesiones', { api: fake.api })
  await userEvent.type(await screen.findByLabelText('Identificador de la cuenta'), USER)
  await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  return fake
}

const confirm = () => userEvent.click(screen.getByRole('button', { name: 'Revocar todas las sesiones' }))

describe('revoke sessions', () => {
  it('asks for confirmation, naming the account, before revoking', async () => {
    const { fetcher } = await review()
    expect(screen.getByRole('alert')).toHaveTextContent(USER)
    expect(fetcher).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByLabelText('Identificador de la cuenta')).toHaveValue(USER)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('reports the result without claiming that every service rejects the token at once', async () => {
    const { sent } = await review({ [ROUTE]: revoked })
    await confirm()

    expect(await screen.findByText('Sesiones revocadas')).toBeInTheDocument()
    expect(screen.getByText(/Otros servicios pueden tardar/)).toBeInTheDocument()
    expect(sent(ROUTE)).toHaveLength(1)
  })

  it('repeats the request after the service was unavailable', async () => {
    const { sent } = await review({ [ROUTE]: [{ status: 503 }, revoked] })
    await confirm()
    await userEvent.click(await screen.findByRole('button', { name: 'Repetir la solicitud' }))

    expect(await screen.findByText('Sesiones revocadas')).toBeInTheDocument()
    expect(sent(ROUTE)).toHaveLength(2)
  })

  it('says when the institution does not have the user', async () => {
    await review({ [ROUTE]: { status: 404 } })
    await confirm()
    expect(await screen.findByText('Usuario no encontrado')).toBeInTheDocument()
  })
})
