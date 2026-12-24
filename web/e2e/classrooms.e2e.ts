import { expect, expectAccessible, expectNoSideScroll, test } from '@mentorapredict/e2e/fixtures'
import type { Page } from '@playwright/test'
import { signIn } from './support/identity'

// Functional tests with a simulated sign-in and API: they cannot run against a deployed environment.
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

const MEMBER = {
  aulaId: AULA.id,
  usuarioId: '77777777-7777-4777-8777-777777777777',
  rol: 'ESTUDIANTE',
  estado: 'ACTIVO',
  nombreVisible: 'Ana Pérez',
  unidoEn: '2026-04-02T12:00:00Z',
  retiradoEn: null,
}

const RETIRED = {
  ...MEMBER,
  usuarioId: '88888888-8888-4888-8888-888888888888',
  nombreVisible: 'Luis Andrade',
  estado: 'RETIRADO',
  retiradoEn: '2026-05-01T12:00:00Z',
}

const ANUNCIO = {
  id: '99999999-9999-4999-8999-999999999999',
  aulaId: AULA.id,
  autorId: AULA.docenteId,
  titulo: 'Bienvenida al aula',
  contenido: 'Revise el sílabo antes de la primera clase.',
  fijado: true,
  publicadoEn: '2026-04-01T13:00:00Z',
  actualizadoEn: '2026-04-01T13:00:00Z',
}

const NEW_ANUNCIO = {
  ...ANUNCIO,
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  titulo: 'Salida al museo',
  contenido: 'Lleve el permiso firmado.',
  fijado: false,
  publicadoEn: '2026-04-10T14:00:00Z',
  actualizadoEn: '2026-04-10T14:00:00Z',
}

/** Answers the AUL facade with invented classrooms, members and announcements. */
async function simulateClassrooms(page: Page) {
  await page.route(`**/api/v1/aulas/${AULA.id}/anuncios`, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 201, json: NEW_ANUNCIO })
      : route.fulfill({ json: [ANUNCIO] }),
  )
  await page.route(`**/api/v1/aulas/${AULA.id}/miembros`, (route) =>
    route.fulfill({ json: [MEMBER, RETIRED] }),
  )
  await page.route(`**/api/v1/aulas/${AULA.id}`, (route) => route.fulfill({ json: AULA }))
  await page.route('**/api/v1/aulas', (route) => route.fulfill({ json: [AULA] }))
}

test('a teacher reads the classroom, its members and its announcements', async ({ page }) => {
  // Four axe scans (list, detail and the two acceptance widths) on a slow machine.
  test.setTimeout(90_000)
  await simulateClassrooms(page)
  await signIn(page, ['DOC'])
  await page.goto('/classrooms')

  await expect(page.getByRole('heading', { name: 'Mis aulas', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: AULA.nombre })).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)

  await page.getByRole('link', { name: new RegExp(AULA.nombre) }).click()

  await expect(page.getByRole('heading', { name: AULA.nombre, level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ana Pérez' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Retirar a Ana Pérez' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Luis Andrade' })).toBeVisible()
  await expect(page.getByText('Retirado')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Retirar a Luis Andrade' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: ANUNCIO.titulo })).toBeVisible()
  await expect(page.getByText('Fijado')).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)

  // The acceptance criterion asks for 360 px and 1440 px.
  await page.setViewportSize({ width: 360, height: 800 })
  await expectNoSideScroll(page)
  await expectAccessible(page)

  await page.setViewportSize({ width: 1440, height: 900 })
  await expectNoSideScroll(page)
  await expectAccessible(page)
})

test('a teacher publishes an announcement', async ({ page }) => {
  await simulateClassrooms(page)
  await signIn(page, ['DOC'])
  await page.goto(`/classrooms/${AULA.id}`)

  await page.getByLabel('Título del anuncio').fill(NEW_ANUNCIO.titulo)
  await page.getByLabel('Contenido del anuncio').fill(NEW_ANUNCIO.contenido)
  await page.getByRole('button', { name: 'Publicar anuncio' }).click()

  await expect(page.getByText('Anuncio publicado')).toBeVisible()
  await expect(page.getByRole('heading', { name: NEW_ANUNCIO.titulo })).toBeVisible()
  await expectAccessible(page)
})

test('a student sees why the list is not available and opens the shared link', async ({
  page,
  pageErrors,
}) => {
  await page.route(`**/api/v1/aulas/${AULA.id}/anuncios`, (route) =>
    route.fulfill({ json: [ANUNCIO] }),
  )
  await page.route(`**/api/v1/aulas/${AULA.id}/miembros`, (route) =>
    route.fulfill({ json: [MEMBER] }),
  )
  await page.route(`**/api/v1/aulas/${AULA.id}`, (route) => route.fulfill({ json: AULA }))
  await page.route('**/api/v1/aulas', (route) => route.fulfill({ status: 403 }))
  await signIn(page, ['EST'])
  await page.goto('/classrooms')

  await expect(page.getByText('La lista de sus aulas aún no está disponible')).toBeVisible()
  await expect(page.getByText('No es un problema de sus datos', { exact: false })).toBeVisible()
  await expectNoSideScroll(page)
  await expectAccessible(page)

  await page.getByLabel('Enlace o identificador del aula').fill(`/classrooms/${AULA.id}`)
  await page.getByRole('button', { name: 'Abrir aula' }).click()

  await expect(page.getByRole('heading', { name: AULA.nombre, level: 1 })).toBeVisible()
  await expectAccessible(page)

  // The 403 is the expected answer of this scenario; the screen turns it into a readable notice.
  pageErrors.splice(
    0,
    pageErrors.length,
    ...pageErrors.filter((error) => !error.includes('status of 403')),
  )
})

test('a student reads the announcements without the publish form', async ({ page }) => {
  await page.route(`**/api/v1/aulas/${AULA.id}/anuncios`, (route) =>
    route.fulfill({ json: [ANUNCIO] }),
  )
  await page.route(`**/api/v1/aulas/${AULA.id}/miembros`, (route) =>
    route.fulfill({ json: [MEMBER] }),
  )
  await page.route(`**/api/v1/aulas/${AULA.id}`, (route) => route.fulfill({ json: AULA }))
  await page.route('**/api/v1/aulas', (route) => route.fulfill({ json: [AULA] }))
  await signIn(page, ['EST'])
  await page.goto('/classrooms')

  await expect(page.getByRole('heading', { name: 'Aulas en las que está matriculado' })).toBeVisible()
  await expectNoSideScroll(page)

  await page.getByRole('link', { name: new RegExp(AULA.nombre) }).click()

  await expect(page.getByRole('heading', { name: ANUNCIO.titulo })).toBeVisible()
  await expect(page.getByLabel('Título del anuncio')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Publicar anuncio' })).toHaveCount(0)
  await expectAccessible(page)
})
