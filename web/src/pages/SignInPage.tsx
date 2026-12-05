import { planSignIn, type LoginMethod } from '@mentorapredict/core/identity/signIn'
import { LogIn } from 'lucide-react'
import { useContext, useState } from 'react'
import { useAuth } from '@/auth/authContext'
import { SignInOptionsContext } from '@/auth/signInOptions'
import { useLoginMethods } from '@/auth/useLoginMethods'
import { Button } from '@/components/atoms/Button'
import { Spinner } from '@/components/atoms/Spinner'
import { Alert } from '@/components/molecules/Alert'
import { PasswordSignInForm } from '@/components/organisms/PasswordSignInForm'
import { CenteredTemplate } from '@/components/templates/CenteredTemplate'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

interface SignInPageProps {
  returnTo: string
  institutionName: string | null
}

/** What the screen offers when the methods of the institution cannot be known, as the server does. */
const KEYCLOAK_ONLY: LoginMethod[] = [{ id: 'keycloak', kind: 'KEYCLOAK', name: 'Keycloak' }]

/**
 * Only the active methods of the institution appear. A user name and a password of the local
 * accounts or Active Directory are typed here; the other providers open their own page.
 */
export function SignInPage({ returnTo, institutionName }: SignInPageProps) {
  const { signIn } = useAuth()
  const options = useContext(SignInOptionsContext)
  const { loading, failed, methods, retry } = useLoginMethods(options.loadMethods)
  const [busy, setBusy] = useState(false)
  /** Name of a provider that cannot be opened yet. */
  const [pending, setPending] = useState<string | null>(null)
  usePageTitle(messages.signIn.action)

  const offered = methods ?? KEYCLOAK_ONLY
  const plan = planSignIn(offered)
  const onlyKeycloak = offered.length === 1 && offered[0]!.kind === 'KEYCLOAK'

  const open = (method: LoginMethod) => {
    // identity-service cannot start the redirect of the other providers yet (MPC-612, MPC-613).
    if (method.kind !== 'KEYCLOAK') return setPending(method.name)
    setBusy(true)
    void signIn(returnTo)
  }

  const buttons = plan.redirects.length > 0 && (
    <div className="flex w-full flex-col gap-3">
      {plan.redirects.map((method) => (
        <Button
          key={method.id}
          className="w-full"
          variant={onlyKeycloak ? 'primary' : 'secondary'}
          busy={busy && method.kind === 'KEYCLOAK'}
          onClick={() => open(method)}
        >
          <LogIn className="size-4" aria-hidden="true" />
          {onlyKeycloak ? messages.signIn.action : messages.signIn.continueWith(method.name)}
        </Button>
      ))}
      {pending && (
        <Alert tone="info" title={messages.signIn.redirectPending(pending)} focus>
          <p>{messages.signIn.redirectPendingBody}</p>
        </Alert>
      )}
    </div>
  )

  const form = plan.passwords.length > 0 && (
    <PasswordSignInForm methods={plan.passwords} submit={options.preview || plan.passwords.some((method) => method.kind === 'LOCAL') ? options.password : null} />
  )

  const divider = buttons && form && (
    <div className="flex w-full items-center gap-3 text-xs text-ink-soft">
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
      <span>{plan.passwordFirst ? messages.signIn.orProvider : messages.signIn.orPassword}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </div>
  )

  return (
    <CenteredTemplate>
      <div className="flex flex-col items-center gap-2 text-center">
        {institutionName && <p className="text-sm font-semibold text-brand">{institutionName}</p>}
        <h1 className="text-2xl font-bold">{messages.signIn.title}</h1>
        <p className="text-ink-soft">{messages.signIn.lead}</p>
      </div>
      {options.preview && (
        <Alert tone="warning" title={messages.signIn.preview.title}>
          <p>{messages.signIn.preview.body}</p>
        </Alert>
      )}
      {loading ? (
        <p role="status" className="flex items-center gap-2 text-ink-soft">
          <Spinner />
          {messages.signIn.loading}
        </p>
      ) : (
        <>
          {failed && (
            <Alert tone="warning" title={messages.signIn.methodsFailed}>
              <Button variant="secondary" onClick={retry}>
                {messages.signIn.retry}
              </Button>
            </Alert>
          )}
          {plan.passwordFirst ? form : buttons}
          {divider}
          {plan.passwordFirst ? buttons : form}
        </>
      )}
      <p className="w-full border-t border-line pt-4 text-center text-xs text-ink-soft">
        {messages.signIn.footer}
      </p>
    </CenteredTemplate>
  )
}
