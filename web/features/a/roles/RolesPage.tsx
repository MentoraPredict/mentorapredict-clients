import { useCallback, useState } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { usePageTitle } from '@/pages/usePageTitle'
import { listPermissions, listRoles, type Role } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { LoadingBlock } from '../identity/LoadingBlock'
import { permissionLabel } from './permissions'
import { RoleForm } from './RoleForm'

interface RolesData {
  roles: Role[]
  catalogue: string[]
}

function RolesContent({ data }: { data: RolesData }) {
  const [created, setCreated] = useState<Role[]>([])
  const roles = [...data.roles, ...created].sort((a, b) => a.name.localeCompare(b.name, 'es'))

  return (
    <>
      <section aria-labelledby="roles-title" className="flex flex-col gap-3">
        <h2 id="roles-title" className="text-xl font-bold">
          Roles definidos en la institución
        </h2>
        {roles.length === 0 ? (
          <Card className="p-6 text-ink-soft">Aún no hay roles personalizados.</Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {roles.map((role) => (
              <li key={role.id}>
                <Card className="flex flex-col gap-3 p-5">
                  <h3 className="font-semibold">{role.name}</h3>
                  <ul aria-label={`Permisos de ${role.name}`} className="flex flex-wrap gap-2">
                    {role.permissions.map((code) => (
                      <li key={code}>
                        <Badge>{permissionLabel(code)}</Badge>
                      </li>
                    ))}
                  </ul>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      <RoleForm catalogue={data.catalogue} onCreated={(role) => setCreated((list) => [...list, role])} />
    </>
  )
}

export default function RolesPage() {
  usePageTitle('Roles personalizados')
  const api = useApi()
  const load = useCallback(async (): Promise<ApiResult<RolesData>> => {
    const [roles, permissions] = await Promise.all([listRoles(api), listPermissions(api)])
    if (!roles.ok) return roles
    if (!permissions.ok) return permissions
    return { ok: true, status: 200, data: { roles: roles.data.roles, catalogue: permissions.data.permissions } }
  }, [api])
  const { result, reload } = useQuery(load)

  return (
    <>
      <PageHeader
        title="Roles personalizados"
        lead="Combine permisos del catálogo para crear roles propios de su institución."
      />
      {!result && <LoadingBlock label="Cargando los roles…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && <RolesContent data={result.data} />}
    </>
  )
}
