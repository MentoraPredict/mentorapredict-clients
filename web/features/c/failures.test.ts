import { describe, expect, it } from 'vitest'
import type { Failure } from '@/api/client'
import { moduleActionFailureTexts, moduleFailureTexts } from './failures'

describe('module C failure copy', () => {
  it('explains a missing endpoint as a module that is not available yet', () => {
    expect(moduleFailureTexts('not-found')).toEqual({
      title: 'Módulo no disponible',
      body: 'La información del módulo de aulas todavía no está publicada por el servicio. Intente más tarde o consulte con la institución.',
    })
    expect(moduleActionFailureTexts('not-found')).toEqual({
      title: 'Módulo no disponible',
      body: 'La información del módulo de aulas todavía no está publicada por el servicio. Intente más tarde o consulte con la institución.',
    })
  })

  it('explains an unavailable or unexpected answer without exposing a status or internal error', () => {
    for (const failure of ['unavailable', 'unexpected'] as const) {
      expect(moduleFailureTexts(failure)).toEqual({
        title: 'Información no cargada',
        body: 'No se pudo cargar la información del módulo. Revise su conexión e intente de nuevo en unos minutos.',
      })
      expect(moduleActionFailureTexts(failure)).toEqual({
        title: 'Información no guardada',
        body: 'No se pudo completar la operación en el módulo de aulas. Intente de nuevo en unos minutos.',
      })
    }
  })

  it('leaves the failures that each screen explains itself untouched', () => {
    const specific: Failure[] = ['invalid', 'unauthenticated', 'forbidden', 'conflict', 'unprocessable']
    for (const failure of specific) {
      expect(moduleFailureTexts(failure)).toEqual({})
      expect(moduleActionFailureTexts(failure)).toEqual({})
    }
  })
})
