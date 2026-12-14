import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createFakeApi } from '@/test/fakeApi'
import { renderSignedIn } from '@/test/renderSignedIn'

describe('representative attendance', () => {
  it('explains that the linked students are not available instead of inventing them', async () => {
    const fake = createFakeApi()
    await renderSignedIn('/asistencia', { roles: ['REP'], api: fake.api })

    expect(
      await screen.findByText(
        'La consulta para representantes aún no está disponible',
        {},
        { timeout: 15_000 },
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'El servicio de aulas todavía no publica la lista de estudiantes vinculados a un representante. Por eso esta pantalla no muestra nombres ni registros que no podamos confirmar con el servicio.',
      ),
    ).toBeInTheDocument()
    expect(fake.fetcher.mock.calls.filter(([input]) => String(input).includes('/v1/asistencias'))).toHaveLength(
      0,
    )
  })
})
