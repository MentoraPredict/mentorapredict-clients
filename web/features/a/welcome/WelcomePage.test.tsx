import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { PublicSettings } from './downloads'
import { createFakeAuthClient, session } from '@/test/fakeAuthClient'
import { renderApp } from '@/test/renderApp'
import WelcomePage from './WelcomePage'

const show = (settings: PublicSettings = {}, { simulable = false, address = '/welcome' } = {}) =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <WelcomePage settings={settings} simulable={simulable} />
    </MemoryRouter>,
  )

const apps = () => within(screen.getByRole('region', { name: 'Aplicaciones y descargas' }))

describe('public page of the platform', () => {
  it('has the sections of a presentation, in order, each reachable from the menu', () => {
    show()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Las señales ya están en el aula')
    const titles = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    expect(titles).toEqual([
      'Qué reunirá la plataforma',
      'Del aula al acompañamiento, en tres pasos',
      'La predicción apoya, no decide',
      'Para cada persona de la institución',
      'Aplicaciones y descargas',
      'Preguntas frecuentes',
      'Entre a la plataforma',
    ])
    const menu = within(screen.getByRole('navigation', { name: 'Secciones' }))
    for (const name of ['Plataforma', 'Cómo funciona', 'Para quién', 'Aplicaciones', 'Preguntas']) {
      expect(menu.getByRole('link', { name })).toHaveAttribute('href', expect.stringMatching(/^#/))
    }
    // Every target of the menu exists.
    for (const id of ['plataforma', 'como-funciona', 'personas', 'aplicaciones', 'preguntas']) {
      expect(document.getElementById(id)).not.toBeNull()
    }
  })

  it('says that the drawings use invented data, and answers the questions that people ask', () => {
    show()
    expect(screen.getAllByText(/datos inventados/).length).toBeGreaterThanOrEqual(2)
    const faq = within(screen.getByRole('region', { name: 'Preguntas frecuentes' }))
    expect(faq.getAllByText(/^¿/)).toHaveLength(5)
    expect(faq.getByText('¿Es un producto comercial?')).toBeInTheDocument()
  })

  it('has the cards of Android, the desktop (Windows) and the web, and none for iPhone, macOS or Linux', () => {
    show()
    expect(apps().getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual(['Android', 'Escritorio', 'Web'])
    expect(apps().getByText('Windows 10 o superior')).toBeInTheDocument()
    expect(screen.queryByText(/iPhone|iPad|macOS|Linux/)).not.toBeInTheDocument()
  })

  it('says that there is no link when none is configured, and offers no download', () => {
    show()
    // Only the downloads: the web is this application and is always there.
    expect(apps().getAllByText('Todavía sin publicar')).toHaveLength(2)
    expect(apps().getByText('Aún no hay un enlace para descargar el APK.')).toBeInTheDocument()
    expect(apps().getByText('Aún no hay un enlace para descargar el instalador.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Descargar APK' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Descargar el instalador' })).not.toBeInTheDocument()
    expect(screen.queryByText(/SHA-256/)).not.toBeInTheDocument()
  })

  it('offers the downloads that are configured, each with its version and checksum', () => {
    show({
      VITE_ANDROID_APK_URL: 'https://example.org/app.apk',
      VITE_ANDROID_VERSION: '0.1.0',
      VITE_ANDROID_SHA256: 'abc123',
      VITE_DESKTOP_URL: 'https://example.org/setup.exe',
      VITE_DESKTOP_VERSION: '0.2.0',
      VITE_DESKTOP_SHA256: 'def456',
    })
    expect(screen.getByRole('link', { name: 'Descargar APK' })).toHaveAttribute('href', 'https://example.org/app.apk')
    expect(screen.getByRole('link', { name: 'Descargar el instalador' })).toHaveAttribute('href', 'https://example.org/setup.exe')
    for (const text of ['0.1.0', 'abc123', '0.2.0', 'def456']) expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByText(/Compare la suma SHA-256/)).toBeInTheDocument()
  })

  it('gives the three applications the same card, and the web one leads to the sign-in', () => {
    show()
    const cards = apps().getAllByRole('listitem')
    expect(cards).toHaveLength(3)
    for (const card of cards) expect(within(card).getByText(/^Entre con la cuenta que le dio su institución/)).toBeInTheDocument()
    const web = within(cards[2]!)
    expect(web.getByText('Disponible')).toBeInTheDocument()
    expect(web.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login')
    expect(web.queryByText(/SHA-256/)).not.toBeInTheDocument()
  })

  it('leads to the sign-in and has a way to skip the header', () => {
    show()
    // In the header, the cover, the closing and the foot.
    const signIn = screen.getAllByRole('link', { name: 'Iniciar sesión' })
    expect(signIn.length).toBeGreaterThanOrEqual(3)
    for (const link of signIn) expect(link).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#contenido')
  })
})

describe('simulation of the downloads, while developing', () => {
  it('is not there when it is not asked for', () => {
    show()
    expect(screen.queryByRole('group', { name: 'Simulación de las descargas' })).not.toBeInTheDocument()
  })

  it('shows the cards with every link published, and then with none', async () => {
    show({}, { simulable: true })
    const bar = within(screen.getByRole('group', { name: 'Simulación de las descargas' }))
    expect(bar.getByRole('button', { name: 'Según la configuración' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('link', { name: 'Descargar APK' })).not.toBeInTheDocument()

    await userEvent.click(bar.getByRole('button', { name: 'Con enlaces' }))
    expect(screen.getByRole('link', { name: 'Descargar APK' })).toHaveAttribute('href', expect.stringContaining('.apk'))
    expect(screen.getByRole('link', { name: 'Descargar el instalador' })).toHaveAttribute('href', expect.stringContaining('.exe'))
    expect(apps().getAllByText('Disponible')).toHaveLength(3)
    expect(screen.getByText('Las direcciones son inventadas.')).toBeInTheDocument()

    await userEvent.click(bar.getByRole('button', { name: 'Sin enlaces' }))
    expect(screen.queryByRole('link', { name: 'Descargar APK' })).not.toBeInTheDocument()
    expect(apps().getAllByText('Todavía sin publicar')).toHaveLength(2)
    // The web card stays: it does not depend on a published file.
    expect(apps().getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login')
  })

  it('hides the links of the settings when the simulation says there are none', async () => {
    show({ VITE_ANDROID_APK_URL: 'https://example.org/app.apk' }, { simulable: true })
    expect(screen.getByRole('link', { name: 'Descargar APK' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sin enlaces' }))
    expect(screen.queryByRole('link', { name: 'Descargar APK' })).not.toBeInTheDocument()
  })

  it('opens already simulated from the address', () => {
    show({}, { simulable: true, address: '/welcome?downloads=with' })
    expect(screen.getByRole('button', { name: 'Con enlaces' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('link', { name: 'Descargar APK' })).toBeInTheDocument()
  })
})

describe('the way to the public page', () => {
  it('opens without a session, at /welcome', async () => {
    renderApp(createFakeAuthClient(), { path: '/welcome' })
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Las señales ya están en el aula')
  })

  it('takes the button to sign in to the sign-in, whose own link goes back to the public page', async () => {
    renderApp(createFakeAuthClient(), { path: '/welcome' })
    await userEvent.click((await screen.findAllByRole('link', { name: 'Iniciar sesión' }))[0]!)
    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Conocer la plataforma' })).toHaveAttribute('href', '/welcome')
  })

  it('sends someone who already has a session from the sign-in to the start page', async () => {
    const fake = createFakeAuthClient({ session: session(['ADM']), returnTo: '/login' })
    renderApp(fake, { path: '/callback' })
    expect(await screen.findByRole('heading', { name: /^Buen(os días|as tardes|as noches)/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Iniciar sesión' })).not.toBeInTheDocument()
  })

  it('shows the public page at the base address to someone without a session', async () => {
    renderApp(createFakeAuthClient(), { path: '/' })
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Las señales ya están en el aula')
  })

  it('shows the start page, and not the public one, at the base address to someone with a session', async () => {
    const fake = createFakeAuthClient({ session: session(['ADM']), returnTo: '/' })
    renderApp(fake, { path: '/callback' })
    expect(await screen.findByRole('heading', { name: /^Buen(os días|as tardes|as noches)/ })).toBeInTheDocument()
    expect(screen.queryByText('Las señales ya están en el aula. Véalas a tiempo.')).not.toBeInTheDocument()
  })

  it('is offered in the sign-in page', async () => {
    renderApp(createFakeAuthClient(), { path: '/login' })
    await userEvent.click(await screen.findByRole('link', { name: 'Conocer la plataforma' }))
    expect(await screen.findByRole('heading', { name: 'Aplicaciones y descargas' })).toBeInTheDocument()
  })
})
