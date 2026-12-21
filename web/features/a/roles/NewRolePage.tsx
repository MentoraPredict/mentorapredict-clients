import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { useDetailCrumb } from '@/app/workspaceContext'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { usePageTitle } from '@/pages/usePageTitle'
import { listPermissions } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { RoleForm } from './RoleForm'

/** The form of a new custom role. When it is saved, the person lands on the page of that role. */
export default function NewRolePage() {
  usePageTitle('Nuevo rol')
  useDetailCrumb('Nuevo rol')
  const api = useApi()
  const navigate = useNavigate()
  // "Duplicar" in the page of a role brings its name and permissions.
  const copy = (useLocation().state as { copy?: { name: string; permissions: string[] } } | null)?.copy
  const load = useCallback(async (): Promise<ApiResult<string[]>> => {
    const answer = await listPermissions(api)
    return answer.ok ? { ...answer, data: answer.data.permissions } : answer
  }, [api])
  const { result, reload } = useQuery(load)

  return (
    <>
      {!result?.ok && <HiddenTitle>Nuevo rol</HiddenTitle>}
      {!result && <LoadingBlock label="Cargando el catálogo de permisos…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && (
        <RoleForm catalogue={result.data} copy={copy} onCreated={(role) => void navigate(`/settings/roles/${role.id}`, { state: { created: true } })} />
      )}
    </>
  )
}
