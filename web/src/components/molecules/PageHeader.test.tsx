import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PageHeader } from './PageHeader'

describe('PageHeader', () => {
  it('puts what the screen is for behind a "?", so that it does not take a line', async () => {
    render(<PageHeader title="Módulos" lead="Los módulos de su plan." />)
    expect(screen.getByRole('heading', { level: 1, name: 'Módulos' })).toBeInTheDocument()
    expect(screen.queryByText('Los módulos de su plan.')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ayuda sobre esta pantalla' }))
    expect(screen.getByRole('note')).toHaveTextContent('Los módulos de su plan.')
  })

  it('has no "?" without a lead, and always shows the data of the thing that it names', () => {
    render(<PageHeader title="8.º A" meta="AULA-1 · Año lectivo 2026" />)
    expect(screen.queryByRole('button', { name: 'Ayuda sobre esta pantalla' })).not.toBeInTheDocument()
    expect(screen.getByText('AULA-1 · Año lectivo 2026')).toBeInTheDocument()
  })
})
