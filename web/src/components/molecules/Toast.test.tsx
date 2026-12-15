import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider, useToast, type ToastOptions } from './Toast'

function Fire({ options, label = 'Avisar' }: { options: ToastOptions; label?: string }) {
  const toast = useToast()
  return (
    <button type="button" onClick={() => toast(options)}>
      {label}
    </button>
  )
}

afterEach(() => vi.useRealTimers())

describe('Toast', () => {
  it('shows the notice without taking the focus, and it goes away by itself', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <Fire options={{ message: 'Rol asignado' }} />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Avisar' }))
    expect(screen.getByText('Rol asignado')).toBeInTheDocument()
    expect(screen.getByText('Rol asignado').closest('[aria-live]')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: 'Avisar' })).toHaveFocus()

    act(() => {
      vi.advanceTimersByTime(7000)
    })
    expect(screen.queryByText('Rol asignado')).not.toBeInTheDocument()
  })

  it('keeps only the last three', async () => {
    render(
      <ToastProvider>
        {['A', 'B', 'C', 'D'].map((name) => (
          <Fire key={name} label={name} options={{ message: `Aviso ${name}` }} />
        ))}
      </ToastProvider>,
    )
    for (const name of ['A', 'B', 'C', 'D']) await userEvent.click(screen.getByRole('button', { name }))
    expect(screen.queryByText('Aviso A')).not.toBeInTheDocument()
    expect(screen.getByText('Aviso B')).toBeInTheDocument()
    expect(screen.getByText('Aviso D')).toBeInTheDocument()
  })

  it('waits while the pointer is on it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <Fire options={{ message: 'Guardado' }} />
      </ToastProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Avisar' }))
    await user.hover(screen.getByText('Guardado'))
    act(() => {
      vi.advanceTimersByTime(20000)
    })
    expect(screen.getByText('Guardado')).toBeInTheDocument()
    await user.unhover(screen.getByText('Guardado'))
    act(() => {
      vi.advanceTimersByTime(7000)
    })
    expect(screen.queryByText('Guardado')).not.toBeInTheDocument()
  })

  it('runs the way back and closes, or closes with its button', async () => {
    const undo = vi.fn()
    render(
      <ToastProvider>
        <Fire options={{ message: 'Rol quitado', action: { label: 'Deshacer', run: undo } }} />
      </ToastProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Avisar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(undo).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Rol quitado')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Avisar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar el aviso' }))
    expect(screen.queryByText('Rol quitado')).not.toBeInTheDocument()
  })

  it('cannot be used outside the provider', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Fire options={{ message: 'x' }} />)).toThrow('useToast needs a ToastProvider')
    error.mockRestore()
  })
})
