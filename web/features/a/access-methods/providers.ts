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
