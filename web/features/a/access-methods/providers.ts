import type { Failure } from '@/api/client'
import type { AccessProviderKind } from '../identity/api'

export const KINDS: Record<AccessProviderKind, string> = {
  LOCAL: 'Cuentas locales',
  KEYCLOAK: 'Keycloak',
  OIDC: 'OpenID Connect',
  SAML: 'SAML',
  ACTIVE_DIRECTORY: 'Active Directory',
}

/** Most providers one institution can keep (contract of identity-service). */
export const MAX_PROVIDERS = 20

/** The server explains a rejection in English (problem detail). */
const REJECTIONS: Record<string, string> = {
  'At least one access provider must stay active': 'Debe quedar al menos un proveedor activo.',
  'A provider that is not available cannot be activated': 'No se puede activar un proveedor que no está disponible.',
  'The institution has a provider with that name': 'Ya existe un proveedor con ese nombre.',
  'The institution already has local accounts': 'La institución ya tiene cuentas locales.',
  'The institution cannot keep more providers': 'La institución alcanzó el máximo de proveedores.',
}

export const rejection = (body: unknown) => {
  const detail = (body as { detail?: unknown } | null)?.detail
  return (typeof detail === 'string' && REJECTIONS[detail]) || 'El servidor rechazó el cambio.'
}

/** Where the table of providers is, and where each provider opens its own page. */
export const PROVIDERS_PATH = '/settings/access-methods'
export const providerPath = (id: string) => `${PROVIDERS_PATH}/${id}`

/** What the bubble of a provider says, in the table and in its page. */
export const stateText = ({ enabled, available }: { enabled: boolean; available: boolean }) =>
  enabled ? 'Activo' : available ? 'Inactivo' : 'No disponible'

/** A failure to show in a notice: the title and the body replace the generic ones. */
export interface ProviderFailure {
  failure: Failure
  title?: string | undefined
  body?: string | undefined
  /** The list changed in the server: the person has to load it again. */
  reload: boolean
}

interface Rejected {
  failure: Failure
  body: unknown
}

/** Why a new provider was not added. */
export const additionFailure = (answer: Rejected): ProviderFailure =>
  answer.failure === 'conflict'
    ? { failure: 'conflict', title: 'No se añadió el método', body: rejection(answer.body), reload: false }
    : answer.failure === 'unavailable'
      ? {
          failure: 'unavailable',
          title: 'Servicio no disponible',
          body: 'No se confirmó el alta. Antes de reintentar, vuelva a cargar la página y revise la lista.',
          reload: false,
        }
      : { failure: answer.failure, reload: false }

/** Why the activation or the position of a provider was not applied. */
export const changeFailure = (answer: Rejected): ProviderFailure =>
  answer.failure === 'conflict'
    ? { failure: 'conflict', title: 'No se aplicó el cambio', body: `${rejection(answer.body)} Se mantiene la configuración anterior.`, reload: false }
    : answer.failure === 'invalid' || answer.failure === 'not-found'
      ? { failure: answer.failure, title: 'La lista cambió en el servidor', body: 'No se guardó nada. Vuelva a cargar la página.', reload: true }
      : { failure: answer.failure, reload: false }
