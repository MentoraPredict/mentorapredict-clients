import { fireEvent, screen } from '@testing-library/react-native'
import { createDemoFetch } from '@/demo/demoApi'
import { renderSignedIn } from '@/test/renderSignedIn'
import { AttendanceScreen } from './attendance/AttendanceScreen'
import { ClassroomDetailScreen } from './classrooms/ClassroomDetailScreen'
import { ClassroomsScreen } from './classrooms/ClassroomsScreen'

const mockRouter = { push: jest.fn(), replace: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() }
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }))

const ACTIVE_CLASSROOM = '11111111-1111-4111-8111-111111111111'
const UNKNOWN_CLASSROOM = '33333333-3333-4333-8333-333333333399'
const STUDENT = 'aaaaaaaa-0000-4000-8000-000000000001'

const answer = (status: number, body: unknown) =>
  ({ ok: status < 300, status, json: async () => body }) as Response

function customFetch(handler: (input: string) => Response | Promise<Response>) {
  return jest.fn(async (input: unknown) => handler(String(input)))
}

beforeEach(() => jest.clearAllMocks())

describe('classrooms on a phone', () => {
  it('lists the classrooms of a teacher and opens one, without controls to change them', async () => {
    await renderSignedIn(<ClassroomsScreen />, ['DOC'])
    expect(await screen.findByText('Matemática 8.º A')).toBeOnTheScreen()
    expect(screen.getByText('Ciencias Naturales 9.º B')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /Crear aula|Cerrar aula|Matricular|Publicar/ })).not.toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir aula Matemática 8.º A' }))
    expect(mockRouter.push).toHaveBeenCalledWith(`/aulas/${ACTIVE_CLASSROOM}`)
  })

  it('filters by school year and refuses an impossible one', async () => {
    await renderSignedIn(<ClassroomsScreen />, ['DOC'])
    const input = await screen.findByLabelText('Filtrar por año lectivo')
    await fireEvent.changeText(input, '1999')
    await fireEvent.press(screen.getByRole('button', { name: 'Filtrar' }))
    expect(screen.getByText('Escriba un año entre 2000 y 2100.')).toBeOnTheScreen()

    await fireEvent.changeText(input, '2025')
    await fireEvent.press(screen.getByRole('button', { name: 'Filtrar' }))
    expect(await screen.findByText('Ciencias Naturales 9.º B')).toBeOnTheScreen()
    expect(screen.queryByText('Matemática 8.º A')).not.toBeOnTheScreen()
  })

  it('lets a student open a classroom by its link when the list is not available', async () => {
    const fetcher = customFetch(() => answer(403, {}))
    await renderSignedIn(<ClassroomsScreen />, ['EST'], fetcher as unknown as typeof fetch)
    expect(await screen.findByText('La lista de sus aulas aún no está disponible')).toBeOnTheScreen()
    expect(screen.getByText('Abrir un aula con su enlace')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Abrir aula' }))
    expect(screen.getByText('Pegue el enlace del aula o escriba su identificador UUID.')).toBeOnTheScreen()
    expect(mockRouter.push).not.toHaveBeenCalled()

    await fireEvent.changeText(
      screen.getByLabelText('Enlace o identificador del aula'),
      `https://escuela.example/aulas/${ACTIVE_CLASSROOM}`,
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir aula' }))
    expect(mockRouter.push).toHaveBeenCalledWith(`/aulas/${ACTIVE_CLASSROOM}`)
  })

  it('shows a student the classrooms where they are enrolled', async () => {
    await renderSignedIn(<ClassroomsScreen />, ['EST'])
    expect(await screen.findByText('Aulas en las que está matriculado')).toBeOnTheScreen()
    expect(await screen.findByText('Matemática 8.º A')).toBeOnTheScreen()
  })
})

describe('classroom detail on a phone', () => {
  it('shows its data, announcements and members without writing controls', async () => {
    await renderSignedIn(<ClassroomDetailScreen id={ACTIVE_CLASSROOM} />, ['DOC'])
    expect(await screen.findByText('Matemática 8.º A')).toBeOnTheScreen()
    expect(screen.getByText('Datos del aula')).toBeOnTheScreen()
    expect(await screen.findByText('Bienvenidos al aula')).toBeOnTheScreen()
    expect(screen.getByText('Prueba de la unidad 1')).toBeOnTheScreen()
    expect(screen.getByText('Rosa Cedeño')).toBeOnTheScreen()
    expect(screen.getByText('María López')).toBeOnTheScreen()
    expect(screen.getByText('Retirado')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /Matricular|Retirar|Publicar|Cerrar|Crear/ })).not.toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Volver a mis aulas' }))
    expect(mockRouter.replace).toHaveBeenCalledWith('/aulas')
  })

  it('says that the classroom was not found when the identifier is not valid', async () => {
    const fetcher = jest.fn()
    await renderSignedIn(<ClassroomDetailScreen id="no-es-uuid" />, ['DOC'], fetcher as unknown as typeof fetch)
    expect(await screen.findByText('Aula no encontrada')).toBeOnTheScreen()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('says that the classroom was not found when the service does not know it', async () => {
    await renderSignedIn(<ClassroomDetailScreen id={UNKNOWN_CLASSROOM} />, ['DOC'])
    expect(await screen.findByText('Aula no encontrada')).toBeOnTheScreen()
  })
})

describe('attendance of a student on a phone', () => {
  it('shows only their own records with the summary of the period', async () => {
    await renderSignedIn(<AttendanceScreen />, ['EST'])
    expect(await screen.findByText(/4 registros en el período consultado/)).toBeOnTheScreen()
    expect(screen.getByText('Sus registros')).toBeOnTheScreen()
    expect(screen.getAllByText('Presente')).toHaveLength(2)
    expect(screen.getByText('Atraso')).toBeOnTheScreen()
    expect(screen.getByText('Falta justificada')).toBeOnTheScreen()
    expect(screen.getByText('Presentes')).toBeOnTheScreen()
    expect(screen.getByText('Faltas justificadas')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /Guardar|Marcar|Registrar/ })).not.toBeOnTheScreen()
  })

  it('does not ask the service for a backwards period', async () => {
    const fetcher = jest.fn(createDemoFetch(0))
    await renderSignedIn(<AttendanceScreen />, ['EST'], fetcher as unknown as typeof fetch)
    await screen.findByText(/4 registros en el período consultado/)
    fetcher.mockClear()

    await fireEvent.changeText(screen.getByLabelText('Desde'), '2999-01-01')
    await fireEvent.press(screen.getByRole('button', { name: 'Consultar' }))
    expect(screen.getByText('Escriba un período válido: la fecha inicial no puede ser posterior a la final.')).toBeOnTheScreen()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('loads more records with the cursor of the service and says when there are no more', async () => {
    const record = (id: string, estado: string) => ({
      id,
      sesionId: '99999999-9999-4999-8999-000000000001',
      estudianteId: STUDENT,
      estado,
      registradaEn: '2026-12-20T13:00:00Z',
      version: 0,
    })
    const fetcher = customFetch((input) => {
      const url = new URL(input, 'http://local')
      if (url.pathname !== '/v1/asistencias') return answer(404, {})
      if (url.searchParams.get('pageToken') === 'next') {
        return answer(200, { registros: [record('r2', 'PERMISO')], siguientePagina: '' })
      }
      return answer(200, { registros: [record('r1', 'ATRASO')], siguientePagina: 'next' })
    })
    await renderSignedIn(<AttendanceScreen />, ['EST'], fetcher as unknown as typeof fetch)
    expect(await screen.findByText(/1 registro en el período consultado/)).toBeOnTheScreen()
    expect(screen.getByText('Atraso')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Cargar más' }))
    expect(await screen.findByText(/2 registros en el período consultado/)).toBeOnTheScreen()
    expect(screen.getByText('Permiso')).toBeOnTheScreen()
    expect(await screen.findByText('No hay más registros')).toBeOnTheScreen()
    expect(fetcher.mock.calls.map((call) => String(call[0])).some((url) => url.includes('pageToken=next'))).toBe(true)
  })

  it('explains a refusal of the service for the student', async () => {
    const fetcher = customFetch(() => answer(403, {}))
    await renderSignedIn(<AttendanceScreen />, ['EST'], fetcher as unknown as typeof fetch)
    expect(await screen.findByText('No puede consultar esta asistencia')).toBeOnTheScreen()
  })
})

describe('attendance of a teacher on a phone', () => {
  it('shows the saved roll call of an active classroom without write controls', async () => {
    await renderSignedIn(<AttendanceScreen />, ['DOC'])
    const active = await screen.findByRole('button', { name: 'Matemática 8.º A · MAT-8A' })
    expect(screen.queryByRole('button', { name: /Ciencias Naturales/ })).not.toBeOnTheScreen()

    await fireEvent.press(active)
    expect(await screen.findByText('La sesión está cerrada')).toBeOnTheScreen()
    expect(screen.getByText(/^Sesión del /)).toBeOnTheScreen()
    expect(screen.getByText('María López')).toBeOnTheScreen()
    expect(screen.getByText('Ana Torres')).toBeOnTheScreen()
    expect(screen.getByText('Presentes')).toBeOnTheScreen()
    expect(screen.queryByRole('button', { name: /Guardar|Marcar|Registrar/ })).not.toBeOnTheScreen()
  })

  it('says honestly when a date has no roll call and marks the students as not recorded', async () => {
    await renderSignedIn(<AttendanceScreen />, ['DOC'])
    await fireEvent.press(await screen.findByRole('button', { name: 'Matemática 8.º A · MAT-8A' }))
    await screen.findByText('La sesión está cerrada')

    await fireEvent.changeText(screen.getByLabelText('Fecha de la clase'), '2001-01-01')
    await fireEvent.press(screen.getByRole('button', { name: 'Consultar' }))
    expect(await screen.findByText('No hay pase de lista registrado')).toBeOnTheScreen()
    expect((await screen.findAllByText('Sin registro')).length).toBeGreaterThan(0)
  })

  it('does not send an invalid date', async () => {
    await renderSignedIn(<AttendanceScreen />, ['DOC'])
    await fireEvent.press(await screen.findByRole('button', { name: 'Matemática 8.º A · MAT-8A' }))
    await screen.findByText('La sesión está cerrada')

    await fireEvent.changeText(screen.getByLabelText('Fecha de la clase'), '31-12-2026')
    await fireEvent.press(screen.getByRole('button', { name: 'Consultar' }))
    expect(screen.getByText('Escriba una fecha válida con formato AAAA-MM-DD.')).toBeOnTheScreen()
  })

  it('explains that a representative consultation is not available yet', async () => {
    await renderSignedIn(<AttendanceScreen />, ['REP'])
    expect(screen.getByText('La consulta para representantes aún no está disponible')).toBeOnTheScreen()
  })
})
