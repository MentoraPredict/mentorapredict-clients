import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import type { Anuncio, Aula, MiembroAula } from './api'

const AULA: Aula = {
  id: '11111111-1111-4111-8111-111111111111',
  anioLectivo: 2026,
  paraleloId: '22222222-2222-4222-8222-222222222222',
  asignaturaId: '33333333-3333-4333-8333-333333333333',
  docenteId: '44444444-4444-4444-8444-444444444444',
  nombre: 'Matemáticas 2A',
  codigo: 'MAT-2A',
  estado: 'ACTIVA',
  creadaEn: '2026-04-01T12:00:00Z',
  actualizadaEn: '2026-04-01T12:00:00Z',
}

const MEMBER_NAME = 'Ana Pérez'

const MEMBER: MiembroAula = {
  aulaId: AULA.id,
  usuarioId: '77777777-7777-4777-8777-777777777777',
  rol: 'ESTUDIANTE',
  estado: 'ACTIVO',
  nombreVisible: MEMBER_NAME,
  unidoEn: '2026-04-02T12:00:00Z',
  retiradoEn: null,
}

const NEW_STUDENT = '88888888-8888-4888-8888-888888888888'

const ANUNCIO: Anuncio = {
  id: '99999999-9999-4999-8999-999999999999',
  aulaId: AULA.id,
  autorId: AULA.docenteId,
  titulo: 'Examen del primer parcial',
  contenido: 'El examen será el viernes a las 08:00.',
  fijado: false,
  publicadoEn: '2026-04-05T15:00:00Z',
  actualizadoEn: '2026-04-05T15:00:00Z',
}

const PINNED_ANUNCIO: Anuncio = {
  ...ANUNCIO,
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  titulo: 'Bienvenida al aula',
  contenido: 'Revise el sílabo antes de la primera clase.',
  fijado: true,
  publicadoEn: '2026-04-01T13:00:00Z',
}

const AULA_ROUTE = `GET /v1/aulas/${AULA.id}`
const MEMBERS_ROUTE = `GET /v1/aulas/${AULA.id}/miembros`
const ANNOUNCEMENTS_ROUTE = `GET /v1/aulas/${AULA.id}/anuncios`
const PUBLISH_ROUTE = `POST /v1/aulas/${AULA.id}/anuncios`
const CLOSE_ROUTE = `POST /v1/aulas/${AULA.id}/cierre`
const ENROLL_ROUTE = `POST /v1/aulas/${AULA.id}/miembros`

async function open(
  routes: Parameters<typeof createFakeApi>[0] = {},
  roles: string[] = ['DOC'],
) {
  const fake = createFakeApi({
    [AULA_ROUTE]: { status: 200, body: AULA },
    [MEMBERS_ROUTE]: { status: 200, body: [MEMBER] },
    [ANNOUNCEMENTS_ROUTE]: { status: 200, body: [ANUNCIO] },
    ...routes,
  })
  await renderSignedIn(`/classrooms/${AULA.id}`, { roles, api: fake.api })
  // The section loads on demand; under a busy machine the first render can take seconds.
  await screen.findByRole('heading', { name: AULA.nombre }, { timeout: 15_000 })
  return fake
}

describe('classroom detail', () => {
  it('shows the classroom data and its active students', async () => {
    await open()

    expect(screen.getByText('Datos del aula')).toBeInTheDocument()
    expect(screen.getByText(AULA.codigo)).toBeInTheDocument()
    expect(screen.getByText(String(AULA.anioLectivo))).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: MEMBER_NAME })).toBeInTheDocument()
    expect(screen.getByText(MEMBER.usuarioId)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Matricular estudiante' })).toBeInTheDocument()
  })

  it('closes the classroom after a confirmation and stops offering member changes', async () => {
    const closed = { ...AULA, estado: 'ARCHIVADA' as const }
    const fake = await open({ [CLOSE_ROUTE]: { status: 200, body: closed } })

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar aula' }))
    const confirmation = await screen.findByRole('alert')
    expect(confirmation).toHaveTextContent(`Confirme el cierre de “${AULA.nombre}”`)

    await userEvent.click(within(confirmation).getByRole('button', { name: 'Cerrar aula' }))

    expect(await screen.findByText('Aula cerrada')).toBeInTheDocument()
    expect(screen.queryByLabelText('Identificador del estudiante')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Retirar/ })).not.toBeInTheDocument()
    expect(fake.fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
  })

  it('returns the focus to the close button when the confirmation is cancelled', async () => {
    await open()
    const trigger = screen.getByRole('button', { name: 'Cerrar aula' })

    await userEvent.click(trigger)
    const confirmation = await screen.findByRole('alert')
    await userEvent.click(within(confirmation).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Cerrar aula' })).toHaveFocus(),
    )
  })

  it('shows a withdrawn member as retired and does not offer to withdraw them again', async () => {
    const retired: MiembroAula = {
      ...MEMBER,
      usuarioId: 'abababab-abab-4bab-8bab-abababababab',
      nombreVisible: 'Luis Andrade',
      estado: 'RETIRADO',
      retiradoEn: '2026-05-01T12:00:00Z',
    }
    await open({ [MEMBERS_ROUTE]: { status: 200, body: [MEMBER, retired] } })

    expect(screen.getByRole('heading', { name: 'Luis Andrade' })).toBeInTheDocument()
    expect(screen.getByText('Retirado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Retirar a ${MEMBER_NAME}` })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retirar a Luis Andrade' })).not.toBeInTheDocument()
  })

  it('enrolls a student and adds the returned membership to the list', async () => {
    const enrolled: MiembroAula = {
      ...MEMBER,
      usuarioId: NEW_STUDENT,
      nombreVisible: 'Luis Andrade',
    }
    const fake = await open({ [ENROLL_ROUTE]: { status: 201, body: enrolled } })

    await userEvent.type(screen.getByLabelText('Identificador del estudiante'), NEW_STUDENT)
    await userEvent.type(screen.getByLabelText('Nombre visible (opcional)'), 'Luis Andrade')
    await userEvent.click(screen.getByRole('button', { name: 'Matricular estudiante' }))

    expect(await screen.findByText('Estudiante matriculado')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Luis Andrade' })).toBeInTheDocument()
    expect(fake.sent(ENROLL_ROUTE)).toEqual([
      { estudianteId: NEW_STUDENT, nombreVisible: 'Luis Andrade' },
    ])
  })

  it('withdraws a student only after the confirmation and removes the row', async () => {
    const withdrawn: MiembroAula = {
      ...MEMBER,
      estado: 'RETIRADO',
      retiradoEn: '2026-05-01T12:00:00Z',
    }
    const fake = await open({
      [`DELETE /v1/aulas/${AULA.id}/miembros/${MEMBER.usuarioId}`]: { status: 200, body: withdrawn },
    })

    await userEvent.click(screen.getByRole('button', { name: `Retirar a ${MEMBER_NAME}` }))
    const confirmation = await screen.findByRole('alert')
    expect(confirmation).toHaveTextContent(`Confirme el retiro de “${MEMBER_NAME}”`)

    await userEvent.click(within(confirmation).getByRole('button', { name: 'Retirar estudiante' }))

    expect(await screen.findByText('Estudiante retirado')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: MEMBER_NAME })).not.toBeInTheDocument()
    expect(screen.getByText('Aún no hay estudiantes matriculados.')).toBeInTheDocument()
    expect(fake.fetcher).toHaveBeenCalledTimes(4)
  })

  it('returns the focus to the student button when the withdrawal is cancelled', async () => {
    const fake = await open()
    const trigger = screen.getByRole('button', { name: `Retirar a ${MEMBER_NAME}` })

    await userEvent.click(trigger)
    const confirmation = await screen.findByRole('alert')
    await userEvent.click(within(confirmation).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(trigger).toHaveFocus())
    expect(fake.fetcher.mock.calls.filter(([, init]) => init?.method === 'DELETE')).toHaveLength(0)
  })

  it('explains the closed classroom rejection when the change races with the closing', async () => {
    await open({ [ENROLL_ROUTE]: { status: 409 } })

    await userEvent.type(screen.getByLabelText('Identificador del estudiante'), NEW_STUDENT)
    await userEvent.click(screen.getByRole('button', { name: 'Matricular estudiante' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('El aula está cerrada')
    expect(screen.getByRole('heading', { name: MEMBER_NAME })).toBeInTheDocument()
  })

  it('shows a closed classroom without management forms', async () => {
    await open({ [AULA_ROUTE]: { status: 200, body: { ...AULA, estado: 'ARCHIVADA' } } })

    expect(screen.getByText('El aula está cerrada')).toBeInTheDocument()
    expect(screen.getByText('Aula cerrada')).toBeInTheDocument()
    expect(screen.queryByLabelText('Identificador del estudiante')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Retirar/ })).not.toBeInTheDocument()
  })

  it('reports a classroom that the institution does not have', async () => {
    const fake = createFakeApi({
      [AULA_ROUTE]: { status: 404 },
      [MEMBERS_ROUTE]: { status: 404 },
    })
    await renderSignedIn(`/classrooms/${AULA.id}`, { roles: ['DOC'], api: fake.api })

    expect(await screen.findByText('Aula no encontrada', {}, { timeout: 15_000 })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: AULA.nombre })).not.toBeInTheDocument()
  })
})

describe('classroom announcements', () => {
  it('lists the announcements with the pinned one first', async () => {
    await open({ [ANNOUNCEMENTS_ROUTE]: { status: 200, body: [ANUNCIO, PINNED_ANUNCIO] } })

    const section = (await screen.findByRole('heading', { name: 'Anuncios' })).closest('section')!
    const items = await within(section).findAllByRole('listitem')

    expect(within(items[0]!).getByRole('heading', { name: PINNED_ANUNCIO.titulo })).toBeInTheDocument()
    expect(within(items[0]!).getByText('Fijado')).toBeInTheDocument()
    expect(within(items[1]!).getByRole('heading', { name: ANUNCIO.titulo })).toBeInTheDocument()
    expect(within(items[1]!).getByText(ANUNCIO.contenido)).toBeInTheDocument()
  })

  it('shows an empty state when the classroom has no announcements', async () => {
    await open({ [ANNOUNCEMENTS_ROUTE]: { status: 200, body: [] } })

    expect(
      await screen.findByText('Aún no hay anuncios. Publique el primero para avisar al curso.'),
    ).toBeInTheDocument()
  })

  it('publishes an announcement once with an idempotency key', async () => {
    const published: Anuncio = {
      ...ANUNCIO,
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      titulo: 'Salida al museo',
      contenido: 'Lleve el permiso firmado.',
      fijado: true,
      publicadoEn: '2026-04-10T14:00:00Z',
    }
    const fake = await open({ [PUBLISH_ROUTE]: { status: 201, body: published } })

    await userEvent.type(screen.getByLabelText('Título del anuncio'), '  Salida al museo  ')
    await userEvent.type(screen.getByLabelText('Contenido del anuncio'), 'Lleve el permiso firmado.')
    await userEvent.click(screen.getByRole('checkbox', { name: /Fijar el anuncio/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Publicar anuncio' }))

    expect(await screen.findByText('Anuncio publicado')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Salida al museo' })).toBeInTheDocument()
    expect(fake.sent(PUBLISH_ROUTE)).toEqual([
      { titulo: 'Salida al museo', contenido: 'Lleve el permiso firmado.', fijado: true },
    ])

    const post = fake.fetcher.mock.calls.find(
      ([input, init]) => init?.method === 'POST' && String(input).endsWith('/anuncios'),
    )!
    const headers = post[1]?.headers as Record<string, string>
    expect(headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('asks for the title and the content before sending anything', async () => {
    const fake = await open()

    await userEvent.click(screen.getByRole('button', { name: 'Publicar anuncio' }))

    expect(screen.getByText('Escriba el título del anuncio.')).toBeInTheDocument()
    expect(screen.getByText('Escriba el contenido del anuncio.')).toBeInTheDocument()
    expect(screen.getByLabelText('Título del anuncio')).toHaveFocus()
    expect(fake.sent(PUBLISH_ROUTE)).toEqual([])
  })

  it('lets a student read the announcements without the publish form', async () => {
    await open({}, ['EST'])

    expect(await screen.findByRole('heading', { name: ANUNCIO.titulo })).toBeInTheDocument()
    expect(screen.queryByLabelText('Título del anuncio')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publicar anuncio' })).not.toBeInTheDocument()
  })

  it('keeps the announcements of a closed classroom in read-only mode', async () => {
    await open({ [AULA_ROUTE]: { status: 200, body: { ...AULA, estado: 'ARCHIVADA' } } })

    expect(await screen.findByText('Anuncios en solo lectura')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publicar anuncio' })).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: ANUNCIO.titulo })).toBeInTheDocument()
  })

  it('offers a retry when the announcements do not load', async () => {
    await open({
      [ANNOUNCEMENTS_ROUTE]: [{ status: 503 }, { status: 200, body: [ANUNCIO] }],
    })

    const alert = await screen.findByRole('alert')
    await userEvent.click(within(alert).getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: ANUNCIO.titulo })).toBeInTheDocument()
  })
})
