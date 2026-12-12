import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'
import type { Page } from '@playwright/test'
import { signIn } from './support/identity'

test.skip(!!process.env.E2E_BASE_URL, 'needs the simulated sign-in')

const AULA = {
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

const ANA = {
  aulaId: AULA.id,
  usuarioId: '77777777-7777-4777-8777-777777777777',
  rol: 'ESTUDIANTE',
  estado: 'ACTIVO',
  nombreVisible: 'Ana Pérez',
  unidoEn: '2026-04-02T12:00:00Z',
  retiradoEn: null,
}

const LUIS = {
  ...ANA,
  usuarioId: '88888888-8888-4888-8888-888888888888',
  nombreVisible: 'Luis Andrade',
}

const SESSION_ID = '99999999-9999-4999-8999-999999999999'

const RECORD = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  sesionId: SESSION_ID,
  estudianteId: ANA.usuarioId,
  estado: 'ATRASO',
  registradaEn: '2026-04-10T13:05:00Z',
  version: 0,
}

const SESSION = {
  id: SESSION_ID,
  aulaId: AULA.id,
  fecha: '2026-04-10',
  estado: 'ABIERTA',
  abiertaEn: '2026-04-10T13:00:00Z',
  cerradaEn: null,
  registros: [RECORD],
}

const STUDENT_RECORD = {
  ...RECORD,
  estudianteId: 'aaaaaaaa-0000-4000-8000-000000000001',
}

const SECOND_STUDENT_RECORD = {
  ...STUDENT_RECORD,
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  estado: 'PRESENTE',
  registradaEn: '2026-04-11T13:00:00Z',
}

async function simulateTeacher(page: Page, onPost: () => void) {
  let saved = false
  await page.route('**/api/v1/pases-de-lista', async (route) => {
    if (route.request().method() !== 'POST') return route.fulfill({ status: 404 })
    onPost()
    await new Promise((resolve) => setTimeout(resolve, 350))
    saved = true
    return route.fulfill({
      status: 201,
      json: {
        id: SESSION_ID,
        aulaId: AULA.id,
        fecha: '2026-04-10',
        estado: 'ABIERTA',
        abiertaEn: SESSION.abiertaEn,
        cerradaEn: null,
        replayed: false,
        resultados: [
          { estudianteId: ANA.usuarioId, registroId: RECORD.id, estado: 'CREATED' },
          { estudianteId: LUIS.usuarioId, registroId: RECORD.id, estado: 'CREATED' },
        ],
      },
    })
  })
  await page.route(`**/api/v1/pases-de-lista/${SESSION_ID}`, (route) =>
    route.fulfill({ json: SESSION }),
  )
  await page.route('**/api/v1/paralelos/**', (route) =>
    route.fulfill({ json: { registros: saved ? [RECORD] : [], siguientePagina: '' } }),
  )
  await page.route(`**/api/v1/aulas/${AULA.id}/miembros`, (route) =>
    route.fulfill({ json: [ANA, LUIS] }),
  )
  await page.route('**/api/v1/aulas', (route) => route.fulfill({ json: [AULA] }))
}

test('CP-ATT-001: a teacher marks the roster and saves one roll call', async ({ page }) => {
  let posts = 0
  let idempotencyKey = ''
  await simulateTeacher(page, () => {
    posts += 1
  })
  await page.route('**/api/v1/pases-de-lista', (route) => {
    idempotencyKey = route.request().headers()['idempotency-key'] ?? idempotencyKey
    return route.fallback()
  })

  await signIn(page, ['DOC'])
  await page.goto('/asistencia')

  await expect(page.getByRole('heading', { name: 'Asistencia', level: 1 })).toBeVisible()
  await page.getByLabel('Aula').selectOption(AULA.id)
  await expect(page.getByRole('group', { name: 'Ana Pérez' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Luis Andrade' })).toBeVisible()

  await page
    .getByRole('group', { name: 'Luis Andrade' })
    .getByRole('radio', { name: 'Falta justificada' })
    .check()
  await page.getByRole('button', { name: 'Guardar pase de lista' }).dblclick()

  await expect(page.getByText('Pase de lista registrado')).toBeVisible()
  await expect(page.getByText('Se registraron 2 estudiantes. La hora la asignó el servidor.')).toBeVisible()
  await expect(page.getByText('Sesión del 10 de abril de 2026')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Guardar pase de lista' })).toHaveCount(0)
  expect(posts).toBe(1)
  expect(idempotencyKey).toMatch(/^[0-9a-f-]{36}$/)

  await expectNoSideScroll(page)
  await expectAccessible(page)

  await page.setViewportSize({ width: 360, height: 800 })
  await expectNoSideScroll(page)
  await expectAccessible(page)

  await page.setViewportSize({ width: 1440, height: 900 })
  await expectNoSideScroll(page)
  await expectAccessible(page)
})

test('a student reads only their own attendance and can load more', async ({ page }) => {
  const requested: string[] = []
  let pageNumber = 0
  await page.route('**/api/v1/asistencias?*', (route) => {
    requested.push(route.request().url())
    pageNumber += 1
    return route.fulfill({
      json: {
        registros: [pageNumber === 1 ? STUDENT_RECORD : SECOND_STUDENT_RECORD],
        siguientePagina: pageNumber === 1 ? 'cursor-2' : '',
      },
    })
  })

  await signIn(page, ['EST'])
  await page.goto('/asistencia')

  await expect(page.getByRole('heading', { name: 'Asistencia', level: 1 })).toBeVisible()
  await expect(page.getByText('Atraso', { exact: true })).toBeVisible()
  await expect(page.getByText('10 de abril de 2026')).toBeVisible()
  await expect(page.getByLabel('Identificador del estudiante')).toHaveCount(0)
  await expect(page.getByText(/el navegador no calcula esa hora/)).toBeVisible()
  expect(requested[0]).toContain('estudianteId=aaaaaaaa-0000-4000-8000-000000000001')

  await page.getByRole('button', { name: 'Cargar más' }).click()
  await expect(page.getByText('No hay más registros')).toBeVisible()
  expect(requested[1]).toContain('pageToken=cursor-2')

  await expectNoSideScroll(page)
  await expectAccessible(page)

  await page.setViewportSize({ width: 360, height: 800 })
  await expectNoSideScroll(page)
  await expectAccessible(page)
})

test('a representative sees an honest notice instead of unknown students', async ({ page }) => {
  await signIn(page, ['REP'])
  await page.goto('/asistencia')

  await expect(
    page.getByText('La consulta para representantes aún no está disponible'),
  ).toBeVisible()
  await expect(page.getByText('El servicio de aulas todavía no publica la lista de estudiantes vinculados a un representante.', { exact: false })).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)
})
