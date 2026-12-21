import { listUsers } from '@mentorapredict/core/identity/api'
import { INSTITUTION_ROLES, isBaseRole } from '@mentorapredict/core/roles'
import { useCallback, useState } from 'react'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { useApi } from '@/workspace/SessionContext'
import { Entry } from '../shared/Entry'
import { Loaded } from '../shared/Loaded'
import { useLoad } from '../shared/useLoad'

const roleName = (code: string) => (isBaseRole(code) ? INSTITUTION_ROLES[code] : 'Rol personalizado')

/** Without accents and in lower case, so that "maria" finds "María". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** The accounts of the institution, to look somebody up. They are created and changed on the web. */
export function PeopleScreen() {
  const api = useApi()
  const load = useCallback(() => listUsers(api), [api])
  const query = useLoad(load)
  const [search, setSearch] = useState('')

  return (
    <>
      <PageHeader title="Personas" lead="Busque una cuenta de su institución y copie su identificador." />
      <TextField label="Buscar por nombre o usuario" value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} />
      <Loaded query={query} label="Cargando las cuentas…">
        {({ users }) => {
          const found = users.filter((user) => plain(`${user.name} ${user.username}`).includes(plain(search.trim())))
          if (found.length === 0) return <Alert tone="info" title="Ninguna cuenta coincide" />
          return found.map((user) => (
            <Entry
              key={user.userId}
              title={user.name}
              lines={[
                `Usuario: ${user.username}`,
                user.roles.length > 0 ? user.roles.map(roleName).join(', ') : 'Sin roles',
                user.active ? 'Cuenta activa' : 'Cuenta desactivada',
                user.userId,
              ]}
            />
          ))
        }}
      </Loaded>
    </>
  )
}
