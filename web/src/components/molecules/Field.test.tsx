import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field, FieldGroup } from './Field'

describe('Field', () => {
  it('pairs each label with its value, and says so when there is no value', () => {
    render(
      <FieldGroup>
        <Field label="Correo" empty="Sin correo" />
        <Field label="Usuario">pcevallos</Field>
      </FieldGroup>,
    )
    const terms = screen.getAllByRole('term')
    expect(terms.map((term) => term.textContent)).toEqual(['Correo', 'Usuario'])
    expect(within(screen.getByText('Usuario').closest('div')!).getByText('pcevallos')).toBeInTheDocument()
    expect(screen.getByText('Sin correo')).toBeInTheDocument()
  })
})
