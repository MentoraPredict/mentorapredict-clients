import { Blocks, ShieldCheck, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '@/components/atoms/Card'
import { Logo } from '@/components/atoms/Logo'
import { messages } from '@/i18n/es-EC'

const ICONS = [Users, Blocks, ShieldCheck]

/** The sign-in: what the platform is on one side, and the way in on the other. A small screen keeps only the way in. */
export function SignInTemplate({ children }: { children: ReactNode }) {
  const text = messages.signIn.panel
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-logo-navy p-12 text-white lg:flex lg:flex-col lg:justify-center">
        <div aria-hidden="true" className="absolute -top-24 -right-24 size-96 rounded-full bg-logo-teal opacity-30" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-20 size-80 rounded-full bg-logo-teal opacity-20" />
        <div className="relative flex max-w-md flex-col gap-8">
          <p className="text-3xl leading-tight font-bold">{text.headline}</p>
          <ul className="flex flex-col gap-4">
            {text.points.map((point, index) => {
              const Icon = ICONS[index]!
              return (
                <li key={point} className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span>{point}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </aside>
      <div className="flex items-center justify-center p-4 sm:p-8">
        <Card className="w-full max-w-md overflow-hidden">
          <div aria-hidden="true" className="h-1.5 bg-linear-to-r from-logo-navy to-logo-teal" />
          <div className="flex flex-col items-center gap-6 p-6 sm:p-8">
            <Logo size="size-12" />
            {children}
          </div>
        </Card>
      </div>
    </main>
  )
}
