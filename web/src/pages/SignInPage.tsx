import { usesPassword, type LoginMethod } from '@mentorapredict/core/identity/signIn'
import { LogIn } from 'lucide-react'
import { useContext, useState, type ComponentProps } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/authContext'
import { EMERGENCY_PATH } from '@/auth/signInPath'
import { SignInOptionsContext } from '@/auth/signInOptions'
import { useLoginMethods } from '@/auth/useLoginMethods'
import { Button } from '@/components/atoms/Button'
import { Spinner } from '@/components/atoms/Spinner'
import { Alert } from '@/components/molecules/Alert'
import { PasswordSignInForm } from '@/components/organisms/PasswordSignInForm'
import { SignInTemplate } from '@/components/templates/SignInTemplate'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

interface MethodButtonsProps {
  methods: LoginMethod[]
  busy: boolean
  /** Name of a provider that cannot be opened yet. */
  pending: string | null
  /** The page of the provider is open in another program. */
  waiting: boolean
  label: (method: LoginMethod) => string
  onOpen: (method: LoginMethod) => void
}

function MethodButtons({ methods, busy, pending, waiting, label, onOpen }: MethodButtonsProps) {
  if (methods.length === 0) return null
  return (
    <div className="flex w-full flex-col gap-3">
      {methods.map((method, index) => (
        <Button
          key={method.id}
          className="w-full"
          variant={index === 0 ? 'primary' : 'secondary'}
          busy={busy && method.kind === 'KEYCLOAK'}
          onClick={() => onOpen(method)}
        >
          <LogIn className="size-4" aria-hidden="true" />
          {label(method)}
        </Button>
      ))}
      {pending && (
        <Alert tone="info" title={messages.signIn.redirectPending(pending)} focus>
          <p>{messages.signIn.redirectPendingBody}</p>
        </Alert>
      )}
      {waiting && (
        <Alert tone="info" title={messages.signIn.continueOutside} focus>
          <p>{messages.signIn.continueOutsideBody}</p>
        </Alert>
      )}
    </div>
  )
}

interface TypedSignInProps {
  method: LoginMethod
  /** It is the only method of the institution. */
  alone: boolean
  submit: ComponentProps<typeof PasswordSignInForm>['submit']
  onOtherMethod: () => void
}

function TypedSignIn({ method, alone, submit, onOtherMethod }: TypedSignInProps) {
  return (
    <>
      <PasswordSignInForm key={method.id} method={method} focus={!alone} submit={submit} />
      {!alone && (
        <Button variant="secondary" className="w-full" onClick={onOtherMethod}>
          {messages.signIn.otherMethod}
        </Button>
      )}
    </>
  )
}

/** What is under the ways to sign in: the presentation and, where it exists, the emergency access. */
function SignInLinks({ emergency }: { emergency: boolean }) {
  return (
    <div className="flex w-full flex-col items-center gap-2 border-t border-line pt-4 text-center text-xs text-ink-soft">
      <Link to="/welcome" className="font-semibold text-brand underline">
        {messages.signIn.about}
      </Link>
      {emergency && (
        <Link to={EMERGENCY_PATH} className="text-ink-soft underline">
          {messages.signIn.emergency}
        </Link>
      )}
    </div>
  )
}

interface SignInPageProps {
  returnTo: string
  institutionName: string | null
}

/**
 * Only the active methods of the institution appear. With more than one, the person chooses first. A
 * user name and a password of the local accounts or Active Directory are typed here; the other
 * providers open their own page.
 */
export function SignInPage({ returnTo, institutionName }: SignInPageProps) {
  const { signIn } = useAuth()
  const options = useContext(SignInOptionsContext)
  const { loading, failed, methods, retry } = useLoginMethods(options.loadMethods)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<string | null>(null)
  const [waiting, setWaiting] = useState(false)
  /** The method with a password the person chose among several. */
  const [chosen, setChosen] = useState<string | null>(null)
  usePageTitle(messages.signIn.action)

  const offered = methods ?? []
  const only = offered.length === 1 ? offered[0]! : null
  /** The method whose form is on screen. */
  const typed = offered.find((method) => usesPassword(method) && method.id === (only?.id ?? chosen))

  const open = (method: LoginMethod) => {
    setPending(null)
    setWaiting(false)
    if (usesPassword(method)) return setChosen(method.id)
    // identity-service cannot start the redirect of the other providers yet (MPC-612).
    if (method.kind !== 'KEYCLOAK') return setPending(method.name)
    setBusy(true)
    void signIn(returnTo, method.id).then(() => {
      if (!options.opensOutside) return
      // This screen stays: the person may close that page and has to be able to open it again.
      setBusy(false)
      setWaiting(true)
    })
  }

  const label = (method: LoginMethod) => {
    if (only?.kind === 'KEYCLOAK') return messages.signIn.action
    return method.kind === 'LOCAL' ? messages.signIn.enterWithPassword : messages.signIn.enterWith(method.name)
  }

  return (
    <SignInTemplate>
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
          {typed ? (
            <TypedSignIn
              method={typed}
              alone={!!only}
              submit={options.preview || offered.some((method) => method.kind === 'LOCAL') ? options.password : null}
              onOtherMethod={() => setChosen(null)}
            />
          ) : (
            <MethodButtons methods={offered} busy={busy} pending={pending} waiting={waiting} label={label} onOpen={open} />
          )}
        </>
      )}
      <SignInLinks emergency={!!options.emergency} />
    </SignInTemplate>
  )
}
