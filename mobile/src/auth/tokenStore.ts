import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

/** Where the refresh token waits between one use of the application and the next. */
export interface TokenStore {
  read(): Promise<string | null>
  write(token: string): Promise<void>
  clear(): Promise<void>
}

const KEY = 'mentorapredict.local-refresh-token'

export function createMemoryTokenStore(initial: string | null = null): TokenStore {
  let kept = initial
  return {
    read: async () => kept,
    write: async (token) => {
      kept = token
    },
    clear: async () => {
      kept = null
    },
  }
}

/**
 * Keystore on Android and Keychain on iOS (DOC-UXD-04, section 5). The preview in the browser has
 * neither: there the session lasts while the page is open.
 */
export function createTokenStore(key = KEY): TokenStore {
  if (Platform.OS === 'web') return createMemoryTokenStore()
  const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }
  return {
    read: () => SecureStore.getItemAsync(key, options),
    write: (token) => SecureStore.setItemAsync(key, token, options),
    clear: () => SecureStore.deleteItemAsync(key, options),
  }
}
