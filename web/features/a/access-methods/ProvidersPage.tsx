import { useCallback } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { usePageTitle } from '@/pages/usePageTitle'
import { getAccessProviders } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { ProviderList } from './ProviderList'

/** The access methods of the institution, in a table. Each row opens its method. */
export function ProvidersPage() {
  usePageTitle('Métodos de acceso')
  const api = useApi()
  const load = useCallback(() => getAccessProviders(api), [api])
  const { result, reload } = useQuery(load)

  return (
    <>
      {!result?.ok && <HiddenTitle>Métodos de acceso</HiddenTitle>}
      {!result && <LoadingBlock label="Cargando los proveedores de acceso…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && <ProviderList providers={result.data.providers} />}
    </>
  )
}
