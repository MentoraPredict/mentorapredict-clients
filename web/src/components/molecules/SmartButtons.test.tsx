import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { KeyRound } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { Ribbon } from './Ribbon'
import { SmartButtons } from './SmartButtons'
import { StatusBar } from './StatusBar'

describe('SmartButtons', () => {
  it('shows the number or the icon, and does what the button says', async () => {
    const open = vi.fn()
    render(
      <SmartButtons
        label="Resumen"
        buttons={[
          { id: 'roles', label: 'Roles', count: 3, onClick: open },
          { id: 'sessions', label: 'Sesiones', icon: KeyRound, onClick: () => undefined },
        ]}
      />,
    )
    expect(screen.getByRole('list', { name: 'Resumen' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '3 Roles' }))
    expect(open).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Sesiones' })).toBeInTheDocument()
  })
})

describe('StatusBar', () => {
  it('marks only the current step', () => {
    render(
      <StatusBar
        label="Estado"
        steps={[
          { id: 'new', label: 'Invitado' },
          { id: 'active', label: 'Activo' },
        ]}
        current="active"
      />,
    )
    expect(screen.getByText('Activo').closest('li')).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Invitado').closest('li')).not.toHaveAttribute('aria-current')
  })
})

describe('Ribbon', () => {
  it('is decoration with the word in it, so the screen must say it in text too', () => {
    render(<Ribbon>Archivado</Ribbon>)
    expect(document.querySelector('[data-ribbon]')).toHaveAttribute('aria-hidden', 'true')
    expect(document.querySelector('[data-ribbon]')).toHaveTextContent('Archivado')
  })
})
