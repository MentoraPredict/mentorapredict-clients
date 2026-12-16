import { withoutTrailingSlashes } from '@mentorapredict/core/text'

export interface AppConfig {
  /** Address of the REST API of module A, without a final slash. Null while it is not configured. */
  apiBaseUrl: string | null
  /** Invented sign-in and data instead of a server: only when asked for, and only while developing. */
  demo: boolean
}

type Name = 'EXPO_PUBLIC_API_BASE_URL' | 'EXPO_PUBLIC_DEMO'

export type Settings = Partial<Record<Name, string>>

/**
 * An address without its final slash. Null when it is missing or not an address. A production build
 * only accepts HTTPS: plain HTTP is for the server of your own computer.
 */
export function readAddress(value: string | undefined, development: boolean): string | null {
  const address = withoutTrailingSlashes(value?.trim() ?? '')
  const accepted = development ? /^https?:\/\/[^/\s]/i : /^https:\/\/[^/\s]/i
  return accepted.test(address) ? address : null
}

export function readConfig(settings: Settings, development: boolean): AppConfig {
  return {
    apiBaseUrl: readAddress(settings.EXPO_PUBLIC_API_BASE_URL, development),
    demo: development && settings.EXPO_PUBLIC_DEMO?.trim() === 'true',
  }
}

// Expo writes each EXPO_PUBLIC_ variable into the application only where it is read by its full name.
export const CONFIG = readConfig(
  {
    EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
    EXPO_PUBLIC_DEMO: process.env.EXPO_PUBLIC_DEMO,
  },
  __DEV__,
)

export const INSTITUTION_NAME = process.env.EXPO_PUBLIC_INSTITUTION_NAME || 'Unidad Educativa de Prueba'
