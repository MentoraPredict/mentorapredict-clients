import { LogIn } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/auth/authContext'
import { Button } from '@/components/atoms/Button'
import { CenteredTemplate } from '@/components/templates/CenteredTemplate'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

interface SignInPageProps {
  returnTo: string
  institutionName: string | null
}

/** The credentials are typed in Keycloak. This application never sees them. */
export function SignInPage({ returnTo, institutionName }: SignInPageProps) {
  const { signIn } = useAuth()
  const [busy, setBusy] = useState(false)
  usePageTitle(messages.signIn.action)

  return (
    <CenteredTemplate>
      <div className="flex flex-col items-center gap-2 text-center">
        {institutionName && <p className="text-sm font-semibold text-brand">{institutionName}</p>}
        <h1 className="text-2xl font-bold">{messages.signIn.title}</h1>
        <p className="text-ink-soft">{messages.signIn.lead}</p>
      </div>
      <Button
        className="w-full"
        busy={busy}
        onClick={() => {
          setBusy(true)
          void signIn(returnTo)
        }}
      >
        <LogIn className="size-4" aria-hidden="true" />
        {messages.signIn.action}
      </Button>
      <p className="w-full border-t border-line pt-4 text-center text-xs text-ink-soft">
        {messages.signIn.footer}
      </p>
    </CenteredTemplate>
  )
}
