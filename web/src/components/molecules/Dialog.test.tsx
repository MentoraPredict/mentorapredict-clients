import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Dialog } from './Dialog'

/** A button that opens a dialog, which has a button that opens another one. */
function Stack() {
  const [first, setFirst] = useState(false)
  const [second, setSecond] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setFirst(true)}>
        Abrir primero
      </button>
      {first && (
        <Dialog title="Primero" onClose={() => setFirst(false)}>
          <button type="button" onClick={() => setSecond(true)}>
            Abrir segundo
          </button>
        </Dialog>
      )}
      {second && (
        <Dialog title="Segundo" onClose={() => setSecond(false)}>
          <input aria-label="Texto" />
        </Dialog>
      )}
    </>
  )
}

/** The veils behind the dialogs: each dialog brings one. */
const veils = () => [...document.body.querySelectorAll('.backdrop-blur-\\[2px\\]')]

describe('Dialog', () => {
  it('opens over the page, blurs it and moves the focus inside', async () => {
    render(<Stack />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir primero' }))

    expect(screen.getByRole('dialog', { name: 'Primero' })).toHaveAttribute('aria-modal', 'true')
    expect(veils()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Abrir segundo' })).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('adds a veil for every dialog that opens, so the background gets darker', async () => {
    render(<Stack />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir primero' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir segundo' }))

    expect(screen.getAllByRole('dialog')).toHaveLength(2)
    expect(veils()).toHaveLength(2)
  })

  it('closes only the one on top with Escape, then the next, and gives the focus back', async () => {
    render(<Stack />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir primero' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir segundo' }))

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Segundo' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Primero' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir segundo' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abrir primero' })).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('closes with its X, with Listo and with a click on the veil', async () => {
    render(<Stack />)
    const open = () => userEvent.click(screen.getByRole('button', { name: 'Abrir primero' }))

    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await open()
    await userEvent.click(veils()[0]!)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the Tab key inside the dialog', async () => {
    render(<Stack />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir primero' }))

    // The focus starts on the first button of the body. The order is: Cerrar, Abrir segundo, Listo.
    await userEvent.tab() // Listo
    await userEvent.tab() // goes around to Cerrar, the first one
    await userEvent.tab() // Abrir segundo
    expect(screen.getByRole('button', { name: 'Abrir segundo' })).toHaveFocus()
    await userEvent.tab({ shift: true }) // Cerrar
    await userEvent.tab({ shift: true }) // goes around to Listo, the last one
    expect(screen.getByRole('button', { name: 'Listo' })).toHaveFocus()
  })
})
