import { CircleAlert, CircleCheck, Clock, Settings, ShieldAlert, WifiOff } from 'lucide-react'
import { useAuth } from '@/auth/authContext'
import { SIGN_IN_PATH } from '@/auth/signInPath'
import { Button } from '@/components/atoms/Button'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Spinner } from '@/components/atoms/Spinner'
import { StateMessage } from '@/components/molecules/StateMessage'
import { CenteredTemplate } from '@/components/templates/CenteredTemplate'
import { basePath } from '@/config/basePath'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

export function LoadingSessionPage() {
  return (
    <CenteredTemplate>
      <p role="status" className="flex items-center gap-3 text-ink-soft">
        <Spinner className="size-5" />
        {messages.loading.session}
      </p>
    </CenteredTemplate>
  )
}

export function SessionExpiredPage({ returnTo }: { returnTo: string }) {
  const { signIn } = useAuth()
  const { title, body, action } = messages.expired
  usePageTitle(title)
  return (
    <CenteredTemplate>
      <StateMessage icon={Clock} tone="warning" title={title} body={body}>
        <Button className="w-full" onClick={() => void signIn(returnTo)}>
          {action}
        </Button>
      </StateMessage>
    </CenteredTemplate>
  )
}

/** The message never says whether the user exists (DOC-A-UXD-02, principle c). */
export function SignInErrorPage() {
  const { title, body, action } = messages.signInError
  usePageTitle(title)
  return (
    <CenteredTemplate>
      <StateMessage icon={CircleAlert} tone="danger" title={title} body={body}>
        {/* A full load starts again with a clean state. */}
        <a href={`${basePath}${SIGN_IN_PATH}`} className={buttonStyles('primary', 'w-full')}>
          {action}
        </a>
      </StateMessage>
    </CenteredTemplate>
  )
}

/** The installed application opens offline: it says why it cannot check the session instead of failing. */
export function OfflineSessionPage() {
  const { title, body, action } = messages.offlineSession
  usePageTitle(title)
  return (
    <CenteredTemplate>
      <StateMessage icon={WifiOff} tone="warning" title={title} body={body}>
        <Button className="w-full" onClick={() => window.location.reload()}>
          {action}
        </Button>
      </StateMessage>
    </CenteredTemplate>
  )
}

export function SignedOutPage() {
  const { title, body, action } = messages.signedOut
  usePageTitle(title)
  return (
    <CenteredTemplate>
      <StateMessage icon={CircleCheck} title={title} body={body}>
        <a href={`${basePath}${SIGN_IN_PATH}`} className={buttonStyles('primary', 'w-full')}>
          {action}
        </a>
      </StateMessage>
    </CenteredTemplate>
  )
}

export function AccountWithoutAccessPage({ platform }: { platform: boolean }) {
  const { signOut } = useAuth()
  const { title, body } = platform ? messages.platformAccount : messages.noAccess
  usePageTitle(title)
  return (
    <CenteredTemplate>
      <StateMessage icon={ShieldAlert} tone="warning" title={title} body={body}>
        <Button variant="secondary" onClick={() => void signOut()}>
          {messages.actions.signOut}
        </Button>
      </StateMessage>
    </CenteredTemplate>
  )
}

export function ConfigErrorPage() {
  return (
    <CenteredTemplate>
      <StateMessage icon={Settings} tone="danger" {...messages.configError} />
    </CenteredTemplate>
  )
}
