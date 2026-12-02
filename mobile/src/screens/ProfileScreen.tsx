import { roleLabel } from '@mentorapredict/core/roles'
import { DataList } from '@/components/molecules/DataList'
import { PageHeader } from '@/components/molecules/PageHeader'
import { useSession } from '@/workspace/SessionContext'

export function ProfileScreen() {
  const { claims, roles } = useSession()

  return (
    <>
      <PageHeader title="Mi perfil" lead="Datos de su sesión." />
      <DataList
        rows={[
          ['Roles', roles.map(roleLabel).join(', ')],
          ['Identificador de la cuenta', claims.sub],
          ['Institución', claims.tid ?? 'Sin institución'],
          ['Forma de ingreso', claims.idp ?? 'No indicada'],
        ]}
      />
    </>
  )
}
