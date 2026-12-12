import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import type { Aula, MiembroAula } from './api'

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

const AULA_ROUTE = `GET /v1/aulas/${AULA.id}`
const MEMBERS_ROUTE = `GET /v1/aulas/${AULA.id}/miembros`
const CLOSE_ROUTE = `POST /v1/aulas/${AULA.id}/cierre`
const ENROLL_ROUTE = `POST /v1/aulas/${AULA.id}/miembros`

async function open(
  routes: Parameters<typeof createFakeApi>[0] = {},
  roles: string[] = ['DOC'],
) {
  const fake = createFakeApi({
    [AULA_ROUTE]: { status: 200, body: AULA },
    [MEMBERS_ROUTE]: { status: 200, body: [MEMBER] },
    ...routes,
  })
  await renderSignedIn(`/aulas/${AULA.id}`, { roles, api: fake.api })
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
    expect(screen.queryByRole('button', { name: 'Retirar' })).not.toBeInTheDocument()
    expect(fake.fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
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

    await userEvent.click(screen.getByRole('button', { name: 'Retirar' }))
    const confirmation = await screen.findByRole('alert')
    expect(confirmation).toHaveTextContent(`Confirme el retiro de “${MEMBER_NAME}”`)

    await userEvent.click(within(confirmation).getByRole('button', { name: 'Retirar estudiante' }))

    expect(await screen.findByText('Estudiante retirado')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: MEMBER_NAME })).not.toBeInTheDocument()
    expect(screen.getByText('Aún no hay estudiantes matriculados.')).toBeInTheDocument()
    expect(fake.fetcher).toHaveBeenCalledTimes(3)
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
    expect(screen.queryByRole('button', { name: 'Retirar' })).not.toBeInTheDocument()
  })

  it('reports a classroom that the institution does not have', async () => {
    const fake = createFakeApi({
      [AULA_ROUTE]: { status: 404 },
      [MEMBERS_ROUTE]: { status: 404 },
    })
    await renderSignedIn(`/aulas/${AULA.id}`, { roles: ['DOC'], api: fake.api })

    expect(await screen.findByText('Aula no encontrada', {}, { timeout: 15_000 })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: AULA.nombre })).not.toBeInTheDocument()
  })
})
