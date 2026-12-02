import { createContext, useContext } from 'react'
import type { ApiClient } from './client'

export const ApiContext = createContext<ApiClient | null>(null)

export function useApi() {
  const value = useContext(ApiContext)
  if (!value) throw new Error('useApi must be used inside ApiContext.')
  return value
}
