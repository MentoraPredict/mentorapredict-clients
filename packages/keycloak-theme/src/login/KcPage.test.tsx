import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import KcPage from './KcPage'
import { getKcContextMock } from './mock'

describe('login theme', () => {
  it('shows the sign-in page in Spanish with the name of the institution', async () => {
    render(<KcPage kcContext={getKcContextMock({ pageId: 'login.ftl' })} />)

    expect(await screen.findByRole('heading', { name: 'Acceder a su cuenta' })).toBeInTheDocument()
    expect(screen.getByLabelText('Usuario o correo electrónico')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mostrar contraseña' })).toBeInTheDocument()
    expect(screen.getByText('Unidad Educativa Ejemplo')).toBeInTheDocument()
  })

  it('does not tell whether the user exists when the credentials are wrong', async () => {
    render(
      <KcPage
        kcContext={getKcContextMock({
          pageId: 'login.ftl',
          overrides: { messagesPerField: { existsError: () => true, getFirstError: () => 'invalidUserMessage' } },
        })}
      />,
    )

    expect(await screen.findByRole('heading', { name: 'Acceder a su cuenta' })).toBeInTheDocument()
  })

  it('asks for the new password in "usted"', async () => {
    render(<KcPage kcContext={getKcContextMock({ pageId: 'login-update-password.ftl' })} />)

    expect(await screen.findByRole('heading', { name: 'Cree una contraseña nueva' })).toBeInTheDocument()
  })
})
