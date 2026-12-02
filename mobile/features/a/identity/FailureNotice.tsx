import type { Failure } from '@mentorapredict/core/api'
import { FAILURE_TEXTS, isRetryable } from '@mentorapredict/core/identity/failures'
import { useRouter, type Href } from 'expo-router'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { useSessionContext } from '@/workspace/SessionContext'

interface FailureNoticeProps {
  failure: Failure
  title?: string
  body?: string
  onRetry?: () => void
}

export function FailureNotice({ failure, title, body, onRetry }: FailureNoticeProps) {
  const router = useRouter()
  const { signOut } = useSessionContext()
  return (
    <Alert tone="danger" title={title ?? FAILURE_TEXTS[failure].title} body={body ?? FAILURE_TEXTS[failure].body}>
      {failure === 'unauthenticated' && (
        <Button
          label="Iniciar sesión de nuevo"
          onPress={() => {
            router.dismissTo('/' as Href)
            void signOut()
          }}
        />
      )}
      {isRetryable(failure) && onRetry && <Button variant="secondary" label="Repetir la solicitud" onPress={onRetry} />}
    </Alert>
  )
}
