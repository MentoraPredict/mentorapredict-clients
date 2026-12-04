export interface OidcConfig {
  issuer: string
  clientId: string
}

export interface AppConfig {
  /** Null while the sign-in is not configured. */
  oidc: OidcConfig | null
}

export type Settings = Partial<Record<'EXPO_PUBLIC_OIDC_ISSUER' | 'EXPO_PUBLIC_OIDC_CLIENT_ID', string>>

/**
 * An address without its final slash. Null when it is missing or not an address. A production build
 * only accepts HTTPS: plain HTTP is for the server of your own computer.
 */
export function readAddress(value: string | undefined, development: boolean): string | null {
  const address = value?.trim().replace(/\/+$/, '') ?? ''
  const accepted = development ? /^https?:\/\/[^/\s]/i : /^https:\/\/[^/\s]/i
  return accepted.test(address) ? address : null
}

export function readConfig(settings: Settings, development: boolean): AppConfig {
  const issuer = readAddress(settings.EXPO_PUBLIC_OIDC_ISSUER, development)
  const clientId = settings.EXPO_PUBLIC_OIDC_CLIENT_ID?.trim()
  return { oidc: issuer && clientId ? { issuer, clientId } : null }
}

// Expo writes each EXPO_PUBLIC_ variable into the application only where it is read by its full name.
export const CONFIG = readConfig(
  {
    EXPO_PUBLIC_OIDC_ISSUER: process.env.EXPO_PUBLIC_OIDC_ISSUER,
    EXPO_PUBLIC_OIDC_CLIENT_ID: process.env.EXPO_PUBLIC_OIDC_CLIENT_ID,
  },
  __DEV__,
)

export const INSTITUTION_NAME = process.env.EXPO_PUBLIC_INSTITUTION_NAME || 'Unidad Educativa de Prueba'
