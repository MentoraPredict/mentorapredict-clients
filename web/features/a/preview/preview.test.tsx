import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

describe('screens without a server contract', () => {
  it.each([
    ['/usuarios/permisos', 'Permisos directos y denegaciones', 'Guardar cambios'],
    ['/usuarios/soporte', 'Acceso excepcional de soporte', 'Aprobar acceso'],
    ['/perfil/correo', 'Cambiar el correo', 'Solicitar el cambio'],
  ])('%s says that it is a preview and does nothing', async (path, title, action) => {
    const { api, fetcher } = createFakeApi()
    await renderSignedIn(path, { api })

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument()
    expect(screen.getByText('Vista preliminar: todavía no está disponible')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: action })).toBeDisabled()
    expect(fetcher).not.toHaveBeenCalled()
  })
})
