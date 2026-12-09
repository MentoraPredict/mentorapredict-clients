import type { ReactNode } from 'react'
import { Card } from '@/components/atoms/Card'
import { Logo } from '@/components/atoms/Logo'

/** Screens without the application shell: sign-in, callback and session states. */
export function CenteredTemplate({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="w-full max-w-md overflow-hidden">
        <div aria-hidden="true" className="h-1.5 bg-linear-to-r from-logo-navy to-logo-teal" />
        <div className="flex flex-col items-center gap-6 p-6 sm:p-8">
          <Logo size="size-10" />
          {children}
        </div>
      </Card>
    </main>
  )
}
