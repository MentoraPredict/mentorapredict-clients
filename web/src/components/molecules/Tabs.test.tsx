import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Tabs } from './Tabs'

function Draft() {
  const [text, setText] = useState('')
  return <input aria-label="Borrador" value={text} onChange={(event) => setText(event.target.value)} />
}

const show = () =>
  render(
    <Tabs
      label="Secciones"
      tabs={[
        { id: 'a', label: 'Primera', content: <Draft /> },
        { id: 'b', label: 'Segunda', content: <p>Contenido B</p> },
        { id: 'c', label: 'Tercera', content: <p>Contenido C</p> },
      ]}
    />,
  )

describe('Tabs', () => {
  it('shows the first tab and changes with a click', async () => {
    show()
    expect(screen.getByRole('tablist', { name: 'Secciones' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Primera' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel', { name: 'Primera' })).toBeInTheDocument()
    // The other panels stay mounted, so that what was written in them is kept, and are only hidden.
    expect(screen.getByText('Contenido B')).not.toBeVisible()

    await userEvent.click(screen.getByRole('tab', { name: 'Segunda' }))
    expect(screen.getByRole('tabpanel', { name: 'Segunda' })).toHaveTextContent('Contenido B')
    expect(screen.getByLabelText('Borrador')).not.toBeVisible()
  })

  it('keeps what was written in a tab while another one is open', async () => {
    show()
    await userEvent.type(screen.getByLabelText('Borrador'), 'sin guardar')
    await userEvent.click(screen.getByRole('tab', { name: 'Segunda' }))
    await userEvent.click(screen.getByRole('tab', { name: 'Primera' }))
    expect(screen.getByLabelText('Borrador')).toHaveValue('sin guardar')
  })

  it('moves with the arrows, Home and End, and only the chosen tab is in the tab order', async () => {
    show()
    screen.getByRole('tab', { name: 'Primera' }).focus()
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveAttribute('tabindex', '-1')

    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveFocus()
    expect(screen.getByRole('tab', { name: 'Segunda' })).toHaveAttribute('aria-selected', 'true')

    await userEvent.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Tercera' })).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Primera' })).toHaveFocus()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Tercera' })).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'Primera' })).toHaveFocus()
  })
})

describe('Tabs chosen from outside', () => {
  it('shows the tab that the screen chooses and tells it when the person chooses another', async () => {
    const changes: string[] = []
    function Harness() {
      const [value, setValue] = useState('a')
      return (
        <>
          <button type="button" onClick={() => setValue('b')}>
            Ir a B
          </button>
          <Tabs
            label="Partes"
            value={value}
            onValueChange={(id) => {
              changes.push(id)
              setValue(id)
            }}
            tabs={[
              { id: 'a', label: 'A', content: <p>Contenido A</p> },
              { id: 'b', label: 'B', content: <p>Contenido B</p> },
            ]}
          />
        </>
      )
    }
    render(<Harness />)
    await userEvent.click(screen.getByRole('button', { name: 'Ir a B' }))
    expect(screen.getByRole('tab', { name: 'B' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('tab', { name: 'A' }))
    expect(changes).toEqual(['a'])
    expect(screen.getByRole('tab', { name: 'A' })).toHaveAttribute('aria-selected', 'true')
  })
})
