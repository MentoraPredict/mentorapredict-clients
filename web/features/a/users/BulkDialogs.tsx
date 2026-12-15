import { assignUserRole, listRoles, revokeUserSessions, type UserItem } from '@mentorapredict/core/identity/api'
import { useCallback, useState } from 'react'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { useWorkspace } from '@/app/workspaceContext'
import { INSTITUTION_ROLES } from '@/auth/roles'
import { Alert } from '@/components/molecules/Alert'
import { Dialog } from '@/components/molecules/Dialog'
import { SelectField } from '@/components/molecules/SelectField'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { BulkUserDialog } from './BulkUserDialog'

interface CommonProps {
  users: readonly UserItem[]
  onClose: () => void
  onFinished: () => void
}

/** Closes the sessions of the people that were selected. */
export function RevokeSessionsDialog({ users, onClose, onFinished }: CommonProps) {
  const api = useApi()
  const { claims } = useWorkspace()
  const own = users.some((user) => user.userId === claims.sub.toLowerCase())
  return (
    <BulkUserDialog
      title="Revocar sesiones"
      users={users}
      confirmLabel="Revocar las sesiones"
      danger
      run={(user) => revokeUserSessions(api, user.userId)}
      onClose={onClose}
      onFinished={onFinished}
    >
      <Alert tone="warning" title="Confirme la revocación">
        <p>Se cerrarán todas las sesiones de estas personas, que tendrán que volver a ingresar.</p>
        {own && <p className="font-semibold">Usted está entre ellas: su sesión actual también se cerrará.</p>}
      </Alert>
    </BulkUserDialog>
  )
}

interface AssignProps extends CommonProps {
  /** The new roles of each user, so that the table shows them without reading the list again. */
  onAssigned: (userId: string, roles: string[]) => void
}

/** Gives one role to the people that were selected. Whoever already has it is left as is. */
export function AssignRoleDialog({ users, onClose, onFinished, onAssigned }: AssignProps) {
  const api = useApi()
  const [role, setRole] = useState('')
  const load = useCallback(() => listRoles(api), [api])
  const { result, reload } = useQuery(load)

  if (!result) {
    return (
      <Dialog title="Asignar un rol" size="lg" onClose={onClose}>
        <LoadingBlock label="Cargando los roles…" />
      </Dialog>
    )
  }
  if (!result.ok) {
    return (
      <Dialog title="Asignar un rol" size="lg" onClose={onClose}>
        <FailureNotice failure={result.failure} onRetry={reload} />
      </Dialog>
    )
  }

  const options = [
    ...Object.entries(INSTITUTION_ROLES).map(([code, name]) => ({ code, name })),
    ...result.data.roles.map((custom) => ({ code: custom.token, name: `${custom.name} (personalizado)` })),
  ]
  const name = options.find((option) => option.code === role)?.name

  return (
    <BulkUserDialog
      title="Asignar un rol"
      users={users}
      confirmLabel={name ? `Asignar «${name}»` : 'Asignar el rol'}
      blocked={role === ''}
      run={async (user) => {
        // Who has the role already is done: nothing is sent.
        if (user.roles.includes(role)) return { ok: true, status: 200, data: null }
        const answer = await assignUserRole(api, user.userId, role)
        if (answer.ok) onAssigned(user.userId, answer.data.roles)
        return answer
      }}
      onClose={onClose}
      onFinished={onFinished}
    >
      <SelectField label="Rol que se asigna" value={role} onChange={(event) => setRole(event.target.value)}>
        <option value="">Elija un rol</option>
        {options.map(({ code, name: label }) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </SelectField>
    </BulkUserDialog>
  )
}
