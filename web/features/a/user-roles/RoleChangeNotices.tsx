import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import type { RoleAction, RoleChanges } from './useRoleChanges'

function failureTexts(action: RoleAction, failure: string) {
  switch (failure) {
    case 'not-found':
      return { title: 'Usuario no encontrado', body: 'Su institución no tiene un usuario con ese identificador.' }
    case 'unprocessable':
      return { title: 'La institución no tiene ese rol', body: 'No se guardó ese cambio. Descarte y vuelva a abrir al usuario.' }
    case 'unavailable':
      return action === 'remove'
        ? {
            title: 'No se pudo retirar el rol',
            body: 'El rol se conserva. Puede que las sesiones ya se rechacen. Repita la solicitud: es seguro.',
          }
        : { title: 'No se pudo asignar el rol', body: 'Repita la solicitud: es seguro.' }
    default:
      return {}
  }
}

/**
 * What the person must see after pressing "Guardar", wherever the roles are: the confirmation before
 * removing roles, the failures and the result. The screen puts it above the record, not inside a tab.
 */
export function RoleChangeNotices({ changes }: { changes: RoleChanges }) {
  const { failed, saved, confirming, removed, own, sending, nameOf } = changes
  return (
    <>
      {failed && (
        <FailureNotice
          failure={failed.result.failure}
          {...failureTexts(failed.action, failed.result.failure)}
          onRetry={() => void changes.apply()}
          retryLabel="Repetir la solicitud"
        />
      )}
      {saved && (
        <Alert tone="success" focus title="Cambios guardados">
          {saved.added.length > 0 && <p>Roles asignados: {saved.added.map(nameOf).join(', ')}.</p>}
          {saved.removed.length > 0 && (
            <p>Roles retirados: {saved.removed.map(nameOf).join(', ')}. Se revocaron las sesiones del usuario antes de retirarlos.</p>
          )}
        </Alert>
      )}
      {confirming && (
        <Alert tone="warning" focus title="Confirme: se retirarán roles">
          <p>
            Antes de retirar un rol se cierran todas las sesiones del usuario, que tendrá que volver a ingresar. Se retirará:{' '}
            {removed.map(nameOf).join(', ')}.
          </p>
          {own && <p className="font-semibold">Es su propia cuenta: su sesión actual también se cerrará.</p>}
          <div className="flex flex-wrap gap-3">
            <Button variant="danger" busy={sending} onClick={() => void changes.apply()}>
              {sending ? 'Guardando…' : 'Confirmar y guardar'}
            </Button>
            <Button variant="secondary" disabled={sending} onClick={changes.keepEditing}>
              Seguir editando
            </Button>
          </div>
        </Alert>
      )}
    </>
  )
}
