import { useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import type { components } from '@/api/contract/identity'
import { useWorkspace } from '@/app/workspaceContext'
import { INSTITUTION_ROLES, isBaseRole } from '@/auth/roles'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { SelectField } from '@/components/molecules/SelectField'
import { assignUserRole, removeUserRole, type Role } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'

type Result = ApiResult<components['schemas']['UserRolesResponse']>
interface Change {
  action: 'assign' | 'remove'
  role: string
}

function failureTexts(change: Change, failure: string) {
  switch (failure) {
    case 'not-found':
      return { title: 'Usuario no encontrado', body: 'Su institución no tiene un usuario con ese identificador.' }
    case 'unprocessable':
      return { title: 'La institución no tiene ese rol', body: 'No se cambió nada. Vuelva a consultar al usuario.' }
    case 'unavailable':
      return change.action === 'remove'
        ? {
            title: 'No se pudo retirar el rol',
            body: 'El rol se conserva. Puede que las sesiones ya se rechacen. Repita la solicitud: es seguro.',
          }
        : { title: 'No se pudo asignar el rol', body: 'Repita la solicitud: es seguro.' }
    default:
      return {}
  }
}

interface UserRolesProps {
  userId: string
  assigned: string[]
  custom: Role[]
}

export function UserRoles({ userId, assigned: initial, custom }: UserRolesProps) {
  const api = useApi()
  const { claims } = useWorkspace()
  const [assigned, setAssigned] = useState(initial)
  const [selected, setSelected] = useState('')
  const [error, setError] = useState<string>()
  /** The role waiting for the confirmation of its removal. */
  const [removing, setRemoving] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [outcome, setOutcome] = useState<{ change: Change; result: Result } | null>(null)
  const own = userId === claims.sub.toLowerCase()

  const roleName = (code: string) => {
    if (isBaseRole(code)) return INSTITUTION_ROLES[code]
    return custom.find((role) => role.token === code)?.name ?? 'Rol personalizado'
  }
  const options = [
    ...Object.entries(INSTITUTION_ROLES).map(([code, name]) => ({ code, name })),
    ...custom.map((role) => ({ code: role.token, name: `${role.name} (personalizado)` })),
  ].filter((option) => !assigned.includes(option.code))

  const apply = async (change: Change) => {
    if (sending) return
    setSending(true)
    setOutcome(null)
    const call = change.action === 'assign' ? assignUserRole : removeUserRole
    const result = await call(api, userId, change.role)
    setSending(false)
    setOutcome({ change, result })
    if (result.ok) {
      setAssigned(result.data.roles)
      setRemoving(null)
      setSelected('')
    }
  }

  const assign = (event: FormEvent) => {
    event.preventDefault()
    if (!selected) return setError('Elija un rol.')
    setError(undefined)
    void apply({ action: 'assign', role: selected })
  }

  return (
    <>
      {outcome && !outcome.result.ok && (
        <FailureNotice
          failure={outcome.result.failure}
          {...failureTexts(outcome.change, outcome.result.failure)}
          onRetry={() => void apply(outcome.change)}
          retryLabel="Repetir la solicitud"
        />
      )}
      {outcome?.result.ok && (
        <Alert
          tone="success"
          focus
          title={`Rol “${roleName(outcome.change.role)}” ${outcome.change.action === 'assign' ? 'asignado' : 'retirado'}`}
        >
          {outcome.change.action === 'remove' && <p>Se revocaron las sesiones del usuario antes de retirar el rol.</p>}
        </Alert>
      )}

      <section aria-labelledby="assigned-title" className="flex flex-col gap-3">
        <h2 id="assigned-title" className="text-xl font-bold">
          Roles asignados
        </h2>
        {assigned.length === 0 ? (
          <Card className="p-6 text-ink-soft">Este usuario no tiene roles asignados en el servicio de identidad.</Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {assigned.map((code) => (
              <li key={code}>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="font-semibold">{roleName(code)}</span>
                  <Button
                    variant="secondary"
                    disabled={sending}
                    aria-label={`Retirar ${roleName(code)}`}
                    onClick={() => {
                      setRemoving(code)
                      setOutcome(null)
                    }}
                  >
                    Retirar
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {removing ? (
        <Card className="max-w-2xl p-6">
          <Alert tone="warning" focus title={`Confirme: retirar “${roleName(removing)}”`}>
            <p>Antes de retirar el rol se cierran todas las sesiones del usuario, que tendrá que volver a ingresar.</p>
            {own && <p className="font-semibold">Es su propia cuenta: su sesión actual también se cerrará.</p>}
          </Alert>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button variant="danger" busy={sending} onClick={() => void apply({ action: 'remove', role: removing })}>
              {sending ? 'Retirando…' : 'Retirar el rol'}
            </Button>
            <Button variant="secondary" disabled={sending} onClick={() => { setRemoving(null); setOutcome(null) }}>
              Cancelar
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="max-w-2xl p-6">
          <h2 className="mb-4 text-xl font-bold">Asignar un rol</h2>
          <form noValidate onSubmit={assign} className="flex flex-col gap-5">
            <SelectField label="Rol" error={error} value={selected} onChange={(event) => setSelected(event.target.value)} disabled={sending}>
              <option value="">Elija un rol</option>
              {options.map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </SelectField>
            <div>
              <Button type="submit" busy={sending}>
                {sending ? 'Asignando…' : 'Asignar rol'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </>
  )
}
