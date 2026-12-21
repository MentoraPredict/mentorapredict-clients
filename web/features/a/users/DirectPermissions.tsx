import {
  putUserPermission,
  readUserPermissions,
  removeUserPermission,
  type DirectPermissions as Permissions,
  type PermissionEffect,
  type PermissionGrant,
} from '@mentorapredict/core/identity/api'
import { PERMISSIONS, type Scope } from '@mentorapredict/core/identity/permissionCatalogue'
import { ceilingOf, permissionLabel, scopeText } from '@mentorapredict/core/identity/permissionGroups'
import { SCOPE_LABELS } from '@mentorapredict/core/identity/permissionTexts'
import { useCallback, useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Button } from '@/components/atoms/Button'
import { Alert } from '@/components/molecules/Alert'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { SelectField } from '@/components/molecules/SelectField'

const FAILURE_TEXTS: Partial<Record<string, { title: string; body: string }>> = {
  unprocessable: {
    title: 'El servidor no aceptó el permiso',
    body: 'Revise el alcance. Algunos datos sensibles solo los tiene un rol base, y nadie puede denegarse permisos a sí mismo.',
  },
  'not-found': { title: 'Usuario no encontrado', body: 'Su institución no tiene un usuario con ese identificador.' },
  unavailable: {
    title: 'No se pudo completar el cambio',
    body: 'Antes de quitar acceso, el servidor cierra las sesiones de la persona. Repita la solicitud: es seguro.',
  },
}

const EFFECTS: Record<PermissionEffect, { title: string; empty: string; remove: string }> = {
  grants: { title: 'Permisos directos', empty: 'Esta persona no tiene permisos directos.', remove: 'Retirar' },
  denials: { title: 'Denegaciones', empty: 'Esta persona no tiene denegaciones.', remove: 'Quitar la denegación' },
}

const sorted = [...PERMISSIONS].sort((a, b) => permissionLabel(a.code).localeCompare(permissionLabel(b.code), 'es'))

/** What one change asks for, kept while the person confirms it. */
interface Change {
  effect: PermissionEffect
  permission: string
  /** Absent to remove. */
  scopes?: string[]
}

/** True if the change takes some access away, and so closes the sessions of the person. */
const takesAway = ({ effect, scopes }: Change) => (effect === 'denials') === (scopes !== undefined)

interface DirectPermissionsProps {
  userId: string
  onChanged?: () => void
}

/**
 * The permissions that were given to one person, or taken away from them, apart from their roles
 * (MPC-147). Each change is sent at once; the ones that take access away ask first.
 */
export function DirectPermissions({ userId, onChanged }: DirectPermissionsProps) {
  const api = useApi()
  const load = useCallback(() => readUserPermissions(api, userId), [api, userId])
  const { result, reload } = useQuery(load)

  if (!result) return <LoadingBlock label="Cargando los permisos directos…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  return <Editor key={userId} userId={userId} initial={result.data} {...(onChanged && { onChanged })} />
}

function Editor({ userId, initial, onChanged }: DirectPermissionsProps & { initial: Permissions }) {
  const api = useApi()
  const { claims } = useWorkspace()
  const own = userId.toLowerCase() === claims.sub.toLowerCase()
  const [data, setData] = useState(initial)
  const [effect, setEffect] = useState<PermissionEffect>('grants')
  const [permission, setPermission] = useState('')
  const [scopes, setScopes] = useState<Scope[]>([])
  const [confirming, setConfirming] = useState<Change | null>(null)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<{ change: Change; answer: ApiResult<Permissions> & { ok: false } } | null>(null)

  const choices = sorted.filter((item) => effect === 'denials' || item.custom)
  const ceiling = permission ? ceilingOf(permission) : []
  const ownDenial = own && effect === 'denials'
  // A grant names at least one scope; a denial without any takes all of them.
  const ready = permission !== '' && !ownDenial && (effect === 'denials' || scopes.length > 0)

  async function send(change: Change) {
    if (sending) return
    setSending(true)
    setFailed(null)
    const answer = change.scopes
      ? await putUserPermission(api, userId, change.effect, change.permission, change.scopes)
      : await removeUserPermission(api, userId, change.effect, change.permission)
    setSending(false)
    setConfirming(null)
    if (!answer.ok) return setFailed({ change, answer })
    setData(answer.data)
    setPermission('')
    setScopes([])
    onChanged?.()
  }

  const ask = (change: Change) => {
    setFailed(null)
    if (takesAway(change)) setConfirming(change)
    else void send(change)
  }

  const list = (kind: PermissionEffect, items: PermissionGrant[]) => (
    <section aria-label={EFFECTS[kind].title} className="flex flex-col gap-2">
      <h4 className="font-semibold">{EFFECTS[kind].title}</h4>
      {items.length === 0 ? (
        <p className="text-ink-soft">{EFFECTS[kind].empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-card border border-line">
          {items.map((item) => (
            <li key={item.permission} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <span>
                <span className="block font-semibold">{permissionLabel(item.permission)}</span>
                <span className="block text-sm text-ink-soft">{scopeText(item.scopes as Scope[])}</span>
              </span>
              <Button
                variant="secondary"
                disabled={sending}
                aria-label={`${EFFECTS[kind].remove}: ${permissionLabel(item.permission)}`}
                onClick={() => ask({ effect: kind, permission: item.permission })}
              >
                {EFFECTS[kind].remove}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )

  return (
    <div className="flex flex-col gap-4">
      {failed && (
        <FailureNotice
          failure={failed.answer.failure}
          {...FAILURE_TEXTS[failed.answer.failure]}
          onRetry={() => void send(failed.change)}
          retryLabel="Repetir la solicitud"
        />
      )}
      {list('grants', data.grants)}
      {list('denials', data.denials)}

      {confirming ? (
        <Alert tone="warning" focus title="Confirme el cambio">
          <p>
            Va a {confirming.effect === 'denials' ? 'denegar' : 'retirar'}{' '}
            <strong>{permissionLabel(confirming.permission)}</strong>. El servidor cierra antes las sesiones de la persona,
            que tendrá que volver a ingresar.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button variant="danger" busy={sending} onClick={() => void send(confirming)}>
              Confirmar
            </Button>
            <Button variant="secondary" disabled={sending} onClick={() => setConfirming(null)}>
              Cancelar
            </Button>
          </div>
        </Alert>
      ) : (
        <fieldset className="flex flex-col items-start gap-3 rounded-card border border-line p-4">
          <legend className="px-1 font-semibold">Dar o denegar un permiso</legend>
          <div className="grid w-full gap-3 sm:grid-cols-2">
            <SelectField
              label="Qué hacer"
              value={effect}
              onChange={(event) => {
                setEffect(event.target.value as PermissionEffect)
                setPermission('')
                setScopes([])
              }}
            >
              <option value="grants">Dar un permiso directo</option>
              <option value="denials">Denegar un permiso</option>
            </SelectField>
            <SelectField
              label="Permiso"
              value={permission}
              onChange={(event) => {
                setPermission(event.target.value)
                setScopes([])
              }}
            >
              <option value="">Elija un permiso</option>
              {choices.map((item) => (
                <option key={item.code} value={item.code}>
                  {permissionLabel(item.code)}
                </option>
              ))}
            </SelectField>
          </div>
          {ownDenial && <p className="text-sm font-semibold text-danger">No puede denegarse permisos a sí mismo.</p>}
          {ceiling.length > 0 && !ownDenial && (
            <fieldset className="flex flex-col gap-1">
              <legend className="text-sm font-semibold">Alcance</legend>
              {ceiling.map((scope) => (
                <label key={scope} className="flex min-h-9 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-4 accent-brand"
                    checked={scopes.includes(scope)}
                    onChange={(event) =>
                      setScopes((now) => (event.target.checked ? [...now, scope] : now.filter((item) => item !== scope)))
                    }
                  />
                  {SCOPE_LABELS[scope]}
                </label>
              ))}
              {effect === 'denials' && <p className="text-sm text-ink-soft">Sin marcar ninguno se deniegan todos.</p>}
            </fieldset>
          )}
          <Button type="button" busy={sending} disabled={!ready} onClick={() => ask({ effect, permission, scopes })}>
            {effect === 'grants' ? 'Dar el permiso' : 'Denegar el permiso'}
          </Button>
        </fieldset>
      )}
    </div>
  )
}
