import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import type { Aula } from './api'

const AULA_A: Aula = {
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

const AULA_B: Aula = {
  ...AULA_A,
  id: '55555555-5555-4555-8555-555555555555',
  anioLectivo: 2025,
  nombre: 'Ciencias 2B',
  codigo: 'CIE-2B',
  estado: 'ARCHIVADA',
}

const NEW_AULA: Aula = {
  ...AULA_A,
  id: '66666666-6666-4666-8666-666666666666',
  nombre: 'Lengua 3A',
  codigo: 'LEN-3A',
}

const LIST = 'GET /v1/aulas'
const CREATE = 'POST /v1/aulas'

/** Fills the creation form with a valid classroom. */
async function fillCreateForm() {
  const year = screen.getByLabelText('Año lectivo')
  await userEvent.clear(year)
  await userEvent.type(year, String(NEW_AULA.anioLectivo))
  await userEvent.type(screen.getByLabelText('Paralelo'), NEW_AULA.paraleloId)
  await userEvent.type(screen.getByLabelText('Asignatura'), NEW_AULA.asignaturaId)
  await userEvent.type(screen.getByLabelText('Nombre del aula'), NEW_AULA.nombre)
  await userEvent.type(screen.getByLabelText('Código del aula'), NEW_AULA.codigo)
}

const submitCreate = () => userEvent.click(screen.getByRole('button', { name: 'Crear aula' }))

/** Opens the section, whose lazy chunk can take seconds to load on a busy machine. */
async function openAulas(fake: ReturnType<typeof createFakeApi>, roles = ['DOC']) {
  await renderSignedIn('/classrooms', { roles, api: fake.api })
  await screen.findByRole('heading', { name: 'Mis aulas' }, { timeout: 15_000 })
}

describe('classroom list', () => {
  it('lists the classrooms of the teacher in name order with their state', async () => {
    const fake = createFakeApi({ [LIST]: { status: 200, body: [AULA_A, AULA_B] } })
    await openAulas(fake)

    const section = (await screen.findByRole('heading', { name: 'Todas las aulas' })).closest('section')!
    const links = await within(section).findAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/classrooms/${AULA_B.id}`,
      `/classrooms/${AULA_A.id}`,
    ])
    expect(within(section).getByText('Activa')).toBeInTheDocument()
    expect(within(section).getByText('Cerrada')).toBeInTheDocument()
  })

  it('filters by school year with the query of the API', async () => {
    const fake = createFakeApi({
      [LIST]: { status: 200, body: [AULA_A] },
      [`${LIST}?anioLectivo=2025`]: { status: 200, body: [AULA_B] },
    })
    await openAulas(fake)
    await screen.findByRole('heading', { name: AULA_A.nombre })

    await userEvent.type(screen.getByLabelText('Filtrar por año lectivo'), '2025')
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(await screen.findByRole('heading', { name: 'Aulas del año 2025' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: AULA_B.nombre })).toBeInTheDocument()
  })

  it('shows a new classroom of another year when a filter is active', async () => {
    const fake = createFakeApi({
      [LIST]: { status: 200, body: [NEW_AULA, AULA_A] },
      [`${LIST}?anioLectivo=2025`]: { status: 200, body: [AULA_B] },
      [CREATE]: { status: 201, body: NEW_AULA },
    })
    await openAulas(fake)
    await screen.findByRole('heading', { name: AULA_A.nombre })

    await userEvent.type(screen.getByLabelText('Filtrar por año lectivo'), '2025')
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar' }))
    await screen.findByRole('heading', { name: 'Aulas del año 2025' })

    await fillCreateForm()
    await submitCreate()

    expect(await screen.findByText(`Aula “${NEW_AULA.nombre}” creada`)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Todas las aulas' })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: NEW_AULA.nombre })).toBeInTheDocument()
    expect(screen.getByLabelText('Filtrar por año lectivo')).toHaveValue(null)
  }, 45_000)

  it('shows an empty state that does not pretend there are classrooms', async () => {
    const fake = createFakeApi({ [LIST]: { status: 200, body: [] } })
    await openAulas(fake)

    expect(await screen.findByText('Aún no hay aulas registradas.')).toBeInTheDocument()
  })

  it('does not ask the service for a year outside the supported range', async () => {
    const fake = createFakeApi({ [LIST]: { status: 200, body: [] } })
    await openAulas(fake)
    await screen.findByText('Aún no hay aulas registradas.')

    await userEvent.type(screen.getByLabelText('Filtrar por año lectivo'), '1999')
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar' }))

    expect(screen.getByText('Escriba un año entre 2000 y 2100.')).toBeInTheDocument()
    expect(fake.fetcher.mock.calls.filter(([, init]) => init?.method === 'GET')).toHaveLength(1)
  })
})

describe('classroom creation', () => {
  it('sends one idempotent request and shows the created classroom', async () => {
    const fake = createFakeApi({
      [LIST]: [
        { status: 200, body: [AULA_A] },
        { status: 200, body: [NEW_AULA, AULA_A] },
      ],
      [CREATE]: { status: 201, body: NEW_AULA },
    })
    await openAulas(fake)
    await screen.findByRole('heading', { name: AULA_A.nombre })

    await fillCreateForm()
    await submitCreate()

    expect(await screen.findByText(`Aula “${NEW_AULA.nombre}” creada`)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: NEW_AULA.nombre })).toBeInTheDocument()
    expect(fake.sent(CREATE)).toEqual([
      {
        anioLectivo: NEW_AULA.anioLectivo,
        paraleloId: NEW_AULA.paraleloId,
        asignaturaId: NEW_AULA.asignaturaId,
        nombre: NEW_AULA.nombre,
        codigo: NEW_AULA.codigo,
      },
    ])

    const post = fake.fetcher.mock.calls.find(([, init]) => init?.method === 'POST')!
    const headers = post[1]?.headers as Record<string, string>
    expect(headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('reuses the key when the creation is retried after a lost answer', async () => {
    const fake = createFakeApi({
      [LIST]: { status: 200, body: [] },
      [CREATE]: ['network-error', { status: 201, body: NEW_AULA }],
    })
    await openAulas(fake)
    await screen.findByText('Aún no hay aulas registradas.')

    await fillCreateForm()
    await submitCreate()
    expect(await screen.findByText('No se confirmó la creación')).toBeInTheDocument()

    await submitCreate()

    expect(await screen.findByText(`Aula “${NEW_AULA.nombre}” creada`)).toBeInTheDocument()
    const posts = fake.fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')
    expect(posts).toHaveLength(2)
    const [first, second] = posts.map(([, init]) => (init?.headers as Record<string, string>)['Idempotency-Key'])
    expect(second).toBe(first)
  })

  it('asks for every field before sending anything', async () => {
    const fake = createFakeApi({ [LIST]: { status: 200, body: [] } })
    await openAulas(fake)
    await screen.findByText('Aún no hay aulas registradas.')

    await submitCreate()

    expect(screen.getByText('Escriba el identificador del paralelo con formato UUID.')).toBeInTheDocument()
    expect(screen.getByText('Escriba el identificador de la asignatura con formato UUID.')).toBeInTheDocument()
    expect(screen.getByText('Escriba el nombre del aula.')).toBeInTheDocument()
    expect(screen.getByText('Escriba el código del aula.')).toBeInTheDocument()
    expect(screen.getByLabelText('Paralelo')).toHaveFocus()
    expect(fake.sent(CREATE)).toEqual([])
  })

  it('explains a forbidden creation without losing the form', async () => {
    const fake = createFakeApi({
      [LIST]: { status: 200, body: [] },
      [CREATE]: { status: 403 },
    })
    await openAulas(fake)
    await screen.findByText('Aún no hay aulas registradas.')

    await fillCreateForm()
    await submitCreate()

    expect(await screen.findByRole('alert')).toHaveTextContent('No puede crear esta aula')
    expect(screen.getByLabelText('Nombre del aula')).toHaveValue(NEW_AULA.nombre)
  })
})

describe('student classrooms', () => {
  it('lists only the classrooms that the service returns for the student', async () => {
    const fake = createFakeApi({ [LIST]: { status: 200, body: [AULA_A, AULA_B] } })
    await openAulas(fake, ['EST'])

    const section = (await screen.findByRole('heading', { name: 'Aulas en las que está matriculado' })).closest(
      'section',
    )!
    const links = await within(section).findAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/classrooms/${AULA_B.id}`,
      `/classrooms/${AULA_A.id}`,
    ])
    expect(within(section).getByText('Activa')).toBeInTheDocument()
    expect(within(section).getByText('Cerrada')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir aula' })).not.toBeInTheDocument()
  })

  it('shows an empty state that does not pretend there are classrooms', async () => {
    const fake = createFakeApi({ [LIST]: { status: 200, body: [] } })
    await openAulas(fake, ['EST'])

    expect(
      await screen.findByText(
        'Aún no está matriculado en ninguna aula. Si su docente le compartió un enlace, ábralo directamente.',
      ),
    ).toBeInTheDocument()
  })

  it('explains a denied list and still opens a classroom from its identifier', async () => {
    const fake = createFakeApi({
      [LIST]: { status: 403 },
      [`GET /v1/aulas/${AULA_A.id}`]: { status: 200, body: AULA_A },
      [`GET /v1/aulas/${AULA_A.id}/miembros`]: { status: 200, body: [] },
      [`GET /v1/aulas/${AULA_A.id}/anuncios`]: { status: 200, body: [] },
    })
    await openAulas(fake, ['EST'])

    expect(
      await screen.findByText('La lista de sus aulas aún no está disponible'),
    ).toBeInTheDocument()

    await userEvent.type(
      screen.getByLabelText('Enlace o identificador del aula'),
      `https://mentora.example/aulas/${AULA_A.id}`,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Abrir aula' }))

    expect(await screen.findByRole('heading', { name: AULA_A.nombre })).toBeInTheDocument()
    expect(screen.queryByText('Cerrar aula')).not.toBeInTheDocument()
    expect(screen.queryByText('Matricular estudiante')).not.toBeInTheDocument()
  })

  it('rejects an identifier that is not a UUID before navigating', async () => {
    const fake = createFakeApi({ [LIST]: { status: 403 } })
    await openAulas(fake, ['EST'])

    await userEvent.type(await screen.findByLabelText('Enlace o identificador del aula'), '123')
    await userEvent.click(screen.getByRole('button', { name: 'Abrir aula' }))

    expect(
      screen.getByText('Pegue el enlace del aula o escriba su identificador UUID.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Enlace o identificador del aula')).toHaveFocus()
    expect(fake.fetcher.mock.calls.filter(([, init]) => init?.method === 'GET')).toHaveLength(1)
  })

  it('explains a missing endpoint as a module that is not available yet', async () => {
    const fake = createFakeApi({ [LIST]: { status: 404 } })
    await openAulas(fake)

    expect(await screen.findByText('Módulo no disponible')).toBeInTheDocument()
    expect(
      screen.getByText(
        'La información del módulo de aulas todavía no está publicada por el servicio. Intente más tarde o consulte con la institución.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/404/)).not.toBeInTheDocument()
  })

  it('offers a retry when the list cannot be loaded', async () => {
    const fake = createFakeApi({
      [LIST]: [{ status: 503 }, { status: 200, body: [AULA_A] }],
    })
    await openAulas(fake, ['EST'])

    expect(await screen.findByText('Información no cargada')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: AULA_A.nombre })).toBeInTheDocument()
  })
})
