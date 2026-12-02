import { useCallback } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { PageHeader } from '@/components/molecules/PageHeader'
import { usePageTitle } from '@/pages/usePageTitle'
import { getAccessProviders } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { LoadingBlock } from '../identity/LoadingBlock'
import { AccessProviders } from './AccessProviders'

export default function AccessMethodsPage() {
  usePageTitle('Métodos de acceso')
  const api = useApi()
  const load = useCallback(() => getAccessProviders(api), [api])
  const { result, reload } = useQuery(load)

  return (
    <>
      <PageHeader
        title="Métodos de acceso"
        lead="Active los proveedores con los que se ingresa a su institución y fije el orden en que se ofrecen. Siempre debe quedar uno activo. Desactivar un proveedor no elimina cuentas."
      />
      {!result && <LoadingBlock label="Cargando los proveedores de acceso…" />}
      {result && !result.ok && <FailureNotice failure={result.failure} onRetry={reload} />}
      {result?.ok && <AccessProviders initial={result.data.providers} onReload={reload} />}
    </>
  )
}
