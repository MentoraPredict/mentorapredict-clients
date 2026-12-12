import { FAILURE_TEXTS, isRetryable } from '@mentorapredict/core/identity/failures'
import { useLocation } from 'react-router'
import type { Failure } from '@/api/client'
import { useAuth } from '@/auth/authContext'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'

interface FailureNoticeProps {
  failure: Failure
  title?: string
  body?: string
  /** Offered only for failures that the same request can overcome. */
  onRetry?: () => void
  retryLabel?: string
}

/** Local copy for module C: a module cannot import from another module. */
export function FailureNotice({
  failure,
  title,
  body,
  onRetry,
  retryLabel = 'Reintentar',
}: FailureNoticeProps) {
  const { signIn } = useAuth()
  const { pathname } = useLocation()
  const retryable = isRetryable(failure)

  return (
    <Alert tone="danger" focus title={title ?? FAILURE_TEXTS[failure].title}>
      <p>{body ?? FAILURE_TEXTS[failure].body}</p>
      {failure === 'unauthenticated' && (
        <Button onClick={() => void signIn(pathname)}>Iniciar sesión de nuevo</Button>
      )}
      {retryable && onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </Alert>
  )
}
