import { Redirect, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { useSessionContext } from '@/workspace/SessionContext'

/** An address that only opens with a session. */
export function SignedInOnly({ children }: { children: ReactNode }) {
  const { session } = useSessionContext()
  return session ? children : <Redirect href={'/' as Href} />
}
