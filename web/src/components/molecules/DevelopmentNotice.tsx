import type { ReactNode } from 'react'
import { Alert } from '@/components/molecules/Alert'

/**
 * For an option that works but has no server behind it yet, and whose place in the product is still to be decided:
 * it says so, and what happens to what is saved. (`PreviewNotice` is for a screen that does nothing at all.)
 */
export function DevelopmentNotice({ children }: { children: ReactNode }) {
  return (
    <Alert tone="info" title="En desarrollo">
      <p>{children}</p>
    </Alert>
  )
}
