import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetInstallPromptForTests, type InstallPromptEvent } from '@/pwa/install'
import { PwaInstallPrompt } from './PwaInstallPrompt'

function offerInstall() {
  const prompt = vi.fn(() => Promise.resolve())
  const event = new Event('beforeinstallprompt', { cancelable: true }) as InstallPromptEvent
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }) })
  act(() => {
    window.dispatchEvent(event)
  })
  return prompt
}

describe('PwaInstallPrompt', () => {
  afterEach(() => {
    resetInstallPromptForTests()
    delete window.mentoraDesktop
  })

  it('stays out of the way until the browser allows installing the application', () => {
    render(<PwaInstallPrompt />)

    expect(screen.queryByText('Instale MentoraPredict en este equipo')).not.toBeInTheDocument()
  })

  it('invites the person to install and uses the browser dialog on click', async () => {
    render(<PwaInstallPrompt />)
    const prompt = offerInstall()

    const invitation = screen.getByRole('complementary', { name: 'Instalar la aplicación' })
    expect(invitation).toHaveTextContent('Instale MentoraPredict en este equipo')
    expect(invitation).toHaveTextContent('Los datos necesitan conexión con el servicio.')

    await userEvent.click(screen.getByRole('button', { name: 'Instalar aplicación' }))

    expect(prompt).toHaveBeenCalledOnce()
    await waitFor(() =>
      expect(screen.queryByRole('complementary', { name: 'Instalar la aplicación' })).not.toBeInTheDocument(),
    )
  })

  it('hides the invitation when the person chooses "Ahora no"', async () => {
    render(<PwaInstallPrompt />)
    offerInstall()
    expect(screen.getByRole('button', { name: 'Ahora no' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Ahora no' }))

    expect(screen.queryByRole('complementary', { name: 'Instalar la aplicación' })).not.toBeInTheDocument()
  })
})
