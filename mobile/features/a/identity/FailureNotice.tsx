import type { Failure } from '@mentorapredict/core/api'
import { FAILURE_TEXTS, isRetryable } from '@mentorapredict/core/identity/failures'
import { useRouter, type Href } from 'expo-router'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { useSessionContext } from '@/workspace/SessionContext'

/** On a phone the usual cause is that nothing answers: it is said so. */
const PHONE_TEXTS: Partial<Record<Failure, { title: string; body: string }>> = {
  unavailable: { title: 'El servidor no responde', body: 'No se pudo completar la operación. Revise su conexión e intente de nuevo.' },
}

interface FailureNoticeProps {
  failure: Failure
  title?: string
  body?: string
  onRetry?: () => void
}

export function FailureNotice({ failure, title, body, onRetry }: FailureNoticeProps) {
  const router = useRouter()
  const { signOut } = useSessionContext()
  const texts = PHONE_TEXTS[failure] ?? FAILURE_TEXTS[failure]
  return (
    <Alert tone="danger" title={title ?? texts.title} body={body ?? texts.body}>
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
