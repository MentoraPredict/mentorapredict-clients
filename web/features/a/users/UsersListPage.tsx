import { listUsers, type UserItem } from '@mentorapredict/core/identity/api'
import { FindUser } from './FindUser'
import { listingUnavailable } from './userListing'
import type { SearchConfig } from '@mentorapredict/core/query/tableQuery'
import { UserPlus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { HiddenTitle } from '@/components/molecules/HiddenTitle'
import { DataTable, type BulkAction, type Column } from '@/components/organisms/DataTable'
import { usePageTitle } from '@/pages/usePageTitle'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { AssignRoleDialog, RevokeSessionsDialog } from './BulkDialogs'
import { downloadCsv } from './exportCsv'
import { METHODS, roleName } from './userTexts'

const STATES: Record<string, string> = { active: 'Activo', inactive: 'Inactivo' }

const SEARCH: SearchConfig<UserItem> = {
  fields: [
    { id: 'name', label: 'Nombre', text: (user) => user.name },
    { id: 'username', label: 'Usuario', text: (user) => user.username },
    { id: 'email', label: 'Correo', text: (user) => user.email ?? '' },
  ],
  filters: [
    { id: 'active', label: 'Activos', group: 'Estado', test: (user) => user.active },
    { id: 'inactive', label: 'Inactivos', group: 'Estado', test: (user) => !user.active },
    { id: 'local', label: 'Cuenta local', group: 'Acceso', test: (user) => user.method === 'LOCAL' },
    { id: 'keycloak', label: 'Keycloak', group: 'Acceso', test: (user) => user.method === 'KEYCLOAK' },
    { id: 'no-roles', label: 'Sin roles', group: 'Roles', test: (user) => user.roles.length === 0 },
    { id: 'no-email', label: 'Sin correo', group: 'Correo', test: (user) => !user.email },
  ],
  groups: [
    { id: 'role', label: 'Rol', keys: (user) => user.roles, valueLabel: roleName },
    { id: 'method', label: 'Acceso', keys: (user) => [user.method], valueLabel: (key) => METHODS[key] ?? key },
    { id: 'state', label: 'Estado', keys: (user) => [user.active ? 'active' : 'inactive'], valueLabel: (key) => STATES[key] ?? key },
  ],
}

const COLUMNS: readonly Column<UserItem>[] = [
  {
    id: 'name',
    label: 'Nombre',
    sort: (user) => user.name,
    cell: (user) => <span className="font-semibold">{user.name}</span>,
  },
  { id: 'email', label: 'Correo', sort: (user) => user.email ?? '', cell: (user) => user.email ?? <span className="text-ink-soft">—</span> },
  {
    id: 'roles',
    label: 'Roles',
    cell: (user) =>
      user.roles.length === 0 ? (
        <span className="text-ink-soft">Sin roles</span>
      ) : (
        <ul aria-label={`Roles de ${user.name}`} className="flex flex-wrap gap-1.5">
          {user.roles.map((role) => (
            <li key={role}>
              <Badge tone="brand">{roleName(role)}</Badge>
            </li>
          ))}
        </ul>
      ),
  },
  { id: 'method', label: 'Acceso', sort: (user) => METHODS[user.method] ?? user.method, cell: (user) => METHODS[user.method] ?? user.method },
  { id: 'state', label: 'Estado', sort: (user) => Number(!user.active), cell: (user) => <Badge tone={user.active ? 'brand' : 'neutral'}>{user.active ? 'Activo' : 'Inactivo'}</Badge> },
]

const TITLE = 'Usuarios'
const HELP = 'Las cuentas de su institución. Abra una para ver y cambiar sus roles y sus sesiones. Marque varias para actuar sobre todas a la vez.'

type Bulk = { kind: 'revoke' | 'assign'; users: UserItem[]; clear: () => void }

const exportRows = (users: readonly UserItem[]) => [
  ['Nombre', 'Usuario', 'Correo', 'Forma de ingreso', 'Estado', 'Roles'],
  ...users.map((user) => [
    user.name,
    user.username,
    user.email ?? '',
    METHODS[user.method] ?? user.method,
    user.active ? 'Activo' : 'Inactivo',
    user.roles.map(roleName).join('; '),
  ]),
]

/** First page of "Usuarios": the users of the institution, the way to create one and actions on several. */
export default function UsersListPage() {
  usePageTitle(TITLE)
  const api = useApi()
  const { actionsHost } = useWorkspace()
  const load = useCallback(() => listUsers(api), [api])
  const { result, reload } = useQuery(load)
  const [bulk, setBulk] = useState<Bulk | null>(null)
  /** Roles that were assigned from the table, so that it shows them without being read again. */
  const [assigned, setAssigned] = useState<Record<string, string[]>>({})

  const rows = useMemo(
    () => (result?.ok ? result.data.users.map((user) => (assigned[user.userId] ? { ...user, roles: assigned[user.userId]! } : user)) : []),
    [result, assigned],
  )

  const actions: readonly BulkAction<UserItem>[] = [
    { id: 'assign', label: 'Asignar rol', run: (users, { clear }) => setBulk({ kind: 'assign', users, clear }) },
    { id: 'revoke', label: 'Revocar sesiones', run: (users, { clear }) => setBulk({ kind: 'revoke', users, clear }) },
    { id: 'export', label: 'Exportar', run: (users) => downloadCsv('usuarios.csv', exportRows(users)) },
  ]

  return (
    <>
      {!result && (
        <>
          <HiddenTitle>{TITLE}</HiddenTitle>
          <LoadingBlock label="Cargando los usuarios…" />
        </>
      )}
      {result && !result.ok && (
        <>
          <HiddenTitle>{TITLE}</HiddenTitle>
          {listingUnavailable(result.failure) ? <FindUser /> : <FailureNotice failure={result.failure} onRetry={reload} />}
        </>
      )}
      {result?.ok && (
        <DataTable
          title={TITLE}
          help={HELP}
          searchHost={actionsHost}
          caption="Usuarios de la institución"
          columns={COLUMNS}
          rows={rows}
          rowKey={(user) => user.userId}
          rowLabel={(user) => user.name}
          bulkActions={actions}
          search={SEARCH}
          searchPlaceholder="Buscar un usuario…"
          emptyText="Aún no hay usuarios en la institución."
          rowHref={(user) => `/users/${user.userId}`}
          emptyHelp="Cree una cuenta local o invite por correo. Después podrá asignarle roles."
          emptyAction={
            <Link to="/users/new" className={buttonStyles('primary')}>
              Crear el primer usuario
            </Link>
          }
          actions={
            <Link to="/users/new" className={buttonStyles('primary')}>
              <UserPlus className="size-4" aria-hidden="true" />
              Nuevo usuario
            </Link>
          }
        />
      )}
      {bulk?.kind === 'revoke' && <RevokeSessionsDialog users={bulk.users} onClose={() => setBulk(null)} onFinished={bulk.clear} />}
      {bulk?.kind === 'assign' && (
        <AssignRoleDialog
          users={bulk.users}
          onClose={() => setBulk(null)}
          onFinished={bulk.clear}
          onAssigned={(userId, roles) => setAssigned((previous) => ({ ...previous, [userId]: roles }))}
        />
      )}
    </>
  )
}
