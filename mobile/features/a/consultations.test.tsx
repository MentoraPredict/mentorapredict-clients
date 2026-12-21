import { fireEvent, screen } from '@testing-library/react-native'
import { renderSignedIn } from '@/test/renderSignedIn'
import { AlertsScreen } from './audit/AlertsScreen'
import { BreachesScreen } from './audit/BreachesScreen'
import { RecordsScreen } from './audit/RecordsScreen'
import { InstitutionScreen } from './institution/InstitutionScreen'
import { ModulesScreen } from './modules/ModulesScreen'
import { PeopleScreen } from './people/PeopleScreen'

jest.mock('expo-router', () => ({ useRouter: () => ({ dismissTo: jest.fn() }) }))

const answering = (status: number) => jest.fn(async () => ({ ok: false, status, json: async () => ({}) }) as Response)

describe('audit on a phone', () => {
  it('lists the alerts in words', async () => {
    await renderSignedIn(<AlertsScreen />)
    expect(await screen.findByText('Accesos fuera de lo habitual')).toBeOnTheScreen()
  })

  it('lists the records and loads more', async () => {
    await renderSignedIn(<RecordsScreen />)
    await fireEvent.press(await screen.findByRole('button', { name: 'Cargar más' }))
    expect((await screen.findAllByText(/^Resultado:/)).length).toBeGreaterThan(20)
  })

  it('shows the time left of a breach and what it reached', async () => {
    await renderSignedIn(<BreachesScreen />)
    expect(await screen.findByText(/para avisar a los afectados/)).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Ver lo que alcanzó' }))
    expect((await screen.findAllByText(/alcanzados$/)).length).toBeGreaterThan(0)
  })
})

describe('the institution on a phone', () => {
  it('shows the data and offers nothing to change', async () => {
    await renderSignedIn(<InstitutionScreen />)
    expect(await screen.findByText('Sostenimiento')).toBeOnTheScreen()
    expect(screen.queryByRole('button')).not.toBeOnTheScreen()
  })

  it('shows the modules with their state', async () => {
    await renderSignedIn(<ModulesScreen />)
    expect(await screen.findByText('Comunicación')).toBeOnTheScreen()
    expect(screen.getByText('Núcleo institucional')).toBeOnTheScreen()
  })
})

describe('people on a phone', () => {
  it('finds somebody without minding the accents', async () => {
    await renderSignedIn(<PeopleScreen />)
    await screen.findByText('Personas')
    const search = screen.getByLabelText('Buscar por nombre o usuario')
    await fireEvent.changeText(search, 'maria')
    expect((await screen.findAllByText(/María/)).length).toBeGreaterThan(0)
    await fireEvent.changeText(search, 'zzzz')
    expect(screen.getByText('Ninguna cuenta coincide')).toBeOnTheScreen()
  })

  it('shows a refusal of the service', async () => {
    await renderSignedIn(<PeopleScreen />, ['ADM'], answering(403))
    expect(await screen.findByText('No tiene permiso')).toBeOnTheScreen()
  })
})
