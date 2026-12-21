import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { IconButton } from './IconButton'

describe('IconButton', () => {
  it('is named by its label, which is also its tooltip, and it works', async () => {
    const onClick = vi.fn()
    render(
      <IconButton label="Quitar Docente" onClick={onClick}>
        <svg aria-hidden="true" />
      </IconButton>,
    )
    const button = screen.getByRole('button', { name: 'Quitar Docente' })
    expect(button).toHaveAttribute('title', 'Quitar Docente')
    expect(button).toHaveAttribute('type', 'button')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is small and square, and red when it removes something', () => {
    render(
      <>
        <IconButton label="Deshacer">
          <svg aria-hidden="true" />
        </IconButton>
        <IconButton label="Quitar" tone="danger">
          <svg aria-hidden="true" />
        </IconButton>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Deshacer' })).toHaveClass('size-8')
    expect(screen.getByRole('button', { name: 'Deshacer' })).not.toHaveClass('text-danger')
    expect(screen.getByRole('button', { name: 'Quitar' })).toHaveClass('size-8', 'text-danger')
  })

  it('does nothing when it is disabled', async () => {
    const onClick = vi.fn()
    render(
      <IconButton label="Quitar" disabled onClick={onClick}>
        <svg aria-hidden="true" />
      </IconButton>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Quitar' }))
    expect(onClick).not.toHaveBeenCalled()
  })
})
