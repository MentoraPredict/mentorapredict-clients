import { roleLabel } from '@mentorapredict/core/roles'
import { DataList } from '@/components/molecules/DataList'
import { PageHeader } from '@/components/molecules/PageHeader'
import { useSession, useSessionContext } from '@/workspace/SessionContext'

export function ProfileScreen() {
  const { claims, roles } = useSession()
  const { institutionName } = useSessionContext()

  return (
    <>
      <PageHeader title="Mi perfil" lead="Datos de su sesión." />
      <DataList
        rows={[
          ['Roles', roles.map(roleLabel).join(', ')],
          ['Identificador de la cuenta', claims.sub],
          ['Institución', institutionName],
          ['Forma de ingreso', claims.idp ?? 'No indicada'],
        ]}
      />
    </>
  )
}
