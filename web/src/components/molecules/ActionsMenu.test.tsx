import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Copy, Link2 } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { ActionsMenu } from './ActionsMenu'

const show = (onLink = vi.fn(), onCopy = vi.fn()) => {
  render(
    <ActionsMenu
      items={[
        { id: 'link', label: 'Enlazar', icon: Link2, onSelect: onLink },
        { id: 'copy', label: 'Duplicar', icon: Copy, onSelect: onCopy, unavailable: 'Aún no disponible' },
      ]}
    />,
  )
  return { onLink, onCopy }
}

describe('ActionsMenu', () => {
  it('opens with the first action focused, and runs the one that is chosen, closing the menu', async () => {
    const { onLink } = show()
    const trigger = screen.getByRole('button', { name: 'Acciones' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('menuitem', { name: 'Enlazar' })).toHaveFocus()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Enlazar' }))
    expect(onLink).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('shows the action that is not available with its reason, and does nothing when it is chosen', async () => {
    const { onCopy } = show()
    await userEvent.click(screen.getByRole('button', { name: 'Acciones' }))
    const item = screen.getByRole('menuitem', { name: /Duplicar/ })
    expect(item).toHaveAttribute('aria-disabled', 'true')
    expect(item).toHaveTextContent('Aún no disponible')

    await userEvent.click(item)
    expect(onCopy).not.toHaveBeenCalled()
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('moves with the arrows and closes with Escape, giving the focus back', async () => {
    show()
    const trigger = screen.getByRole('button', { name: 'Acciones' })
    await userEvent.click(trigger)
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: /Duplicar/ })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Enlazar' })).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})
