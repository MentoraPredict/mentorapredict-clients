import { readMyPermissions, type PermissionGrant } from '@mentorapredict/core/identity/api'
import type { Scope } from '@mentorapredict/core/identity/permissionCatalogue'
import { permissionLabel, scopeText } from '@mentorapredict/core/identity/permissionGroups'
import { SERVICE_LABELS } from '@mentorapredict/core/identity/permissionTexts'
import { useCallback } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'

function byService(grants: readonly PermissionGrant[]) {
  const services = new Map<string, PermissionGrant[]>()
  for (const grant of grants) {
    const service = grant.permission.split('.')[0]!
    services.set(service, [...(services.get(service) ?? []), grant])
  }
  return [...services]
}

/** What the person may do, as identity-service computes it: roles, direct permissions and denials. */
export function MyPermissions() {
  const api = useApi()
  const load = useCallback(() => readMyPermissions(api), [api])
  const { result, reload } = useQuery(load)

  return (
    <Card className="p-6">
      <h2 className="mb-3 font-semibold">Mis permisos</h2>
      {!result ? (
        <LoadingBlock label="Cargando sus permisos…" />
      ) : !result.ok || !Array.isArray(result.data?.grants) ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-ink-soft">No se pudieron consultar sus permisos.</p>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : result.data.grants.length === 0 ? (
        <p className="text-ink-soft">No tiene permisos asignados.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {byService(result.data.grants).map(([service, grants]) => (
            <details key={service} className="rounded-card border border-line p-3">
              <summary className="cursor-pointer font-semibold">
                {SERVICE_LABELS[service] ?? service} ({grants.length})
              </summary>
              <ul className="mt-2 flex flex-col gap-1">
                {grants.map((grant) => (
                  <li key={grant.permission} className="flex flex-wrap justify-between gap-2">
                    <span>{permissionLabel(grant.permission)}</span>
                    <span className="text-sm text-ink-soft">{scopeText(grant.scopes as Scope[])}</span>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
    </Card>
  )
}
