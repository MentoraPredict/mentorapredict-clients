import { USER_FORM_VIEW, USER_MODEL } from '@mentorapredict/core/identity/userViews'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormView } from './FormView'

describe('FormView', () => {
  const show = () =>
    render(
      <FormView
        view={USER_FORM_VIEW}
        fields={USER_MODEL.fields}
        idPrefix="u"
        record={{ firstName: 'Ana', surname: 'Mora', username: 'amora', method: 'LOCAL' }}
        slots={{ 'user.roles': () => <p>Los roles</p> }}
      />,
    )

  it('is the base sheet: the title with its "?", the fields in two columns and the tabs of the view', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Usuario' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ayuda/ })).toBeInTheDocument()
    expect(screen.getByText('Nombre', { selector: 'dt' }).nextElementSibling).toHaveTextContent('Ana')
    expect(screen.getByText('Forma de ingreso', { selector: 'dt' }).nextElementSibling).toHaveTextContent('Cuenta local')
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Roles y permisos', 'Sesiones'])
    expect(screen.getByText('Los roles')).toBeInTheDocument()
  })

  it('names the group of tabs with what the screen says', () => {
    render(<FormView view={USER_FORM_VIEW} fields={USER_MODEL.fields} idPrefix="u" record={{}} tabsLabel="Ajustes del usuario" />)
    expect(screen.getByRole('tablist', { name: 'Ajustes del usuario' })).toBeInTheDocument()
  })
})
