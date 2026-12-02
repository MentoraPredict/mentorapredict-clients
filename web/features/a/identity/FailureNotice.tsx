import { useLocation } from 'react-router'
import type { Failure } from '@/api/client'
import { useAuth } from '@/auth/authContext'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'

const TEXTS: Record<Failure, { title: string; body: string }> = {
  invalid: { title: 'Datos inválidos', body: 'El servidor rechazó los datos. Revíselos e intente de nuevo.' },
  unauthenticated: { title: 'La sesión no es válida', body: 'Ingrese de nuevo para continuar.' },
  forbidden: { title: 'No tiene permiso', body: 'El servidor no autorizó esta operación con su cuenta.' },
  'not-found': { title: 'No encontrado', body: 'El servidor no encontró lo que se pidió.' },
  conflict: { title: 'Conflicto', body: 'La solicitud choca con datos que ya existen.' },
  unprocessable: { title: 'No se pudo procesar', body: 'El servidor no aceptó el contenido de la solicitud.' },
  unavailable: { title: 'Servicio no disponible', body: 'No se pudo completar la operación. Intente de nuevo en unos minutos.' },
  unexpected: { title: 'Ocurrió un error inesperado', body: 'Intente de nuevo. Si continúa, consulte con el soporte.' },
}

interface FailureNoticeProps {
  failure: Failure
  title?: string
  body?: string
  /** Offered only for failures that the same request can overcome. */
  onRetry?: () => void
  retryLabel?: string
}

export function FailureNotice({ failure, title, body, onRetry, retryLabel = 'Reintentar' }: FailureNoticeProps) {
  const { signIn } = useAuth()
  const { pathname } = useLocation()
  const retryable = failure === 'unavailable' || failure === 'unexpected'

  return (
    <Alert tone="danger" focus title={title ?? TEXTS[failure].title}>
      <p>{body ?? TEXTS[failure].body}</p>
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
