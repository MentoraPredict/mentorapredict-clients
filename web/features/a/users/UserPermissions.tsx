import type { Role } from '../identity/api'
import { PermissionBlocks } from '../roles/PermissionBlocks'
import { roleItems, type RoleItem } from '../roles/rolesData'
import { DirectPermissions } from './DirectPermissions'

interface UserPermissionsProps {
  userId: string
  onChanged?: () => void
  /** The roles that the person has now, as the tokens that the service uses. */
  assigned: readonly string[]
  /** The roles that the institution made. */
  custom: readonly Role[]
}

/** The roles of the person, as the items that the blocks show. A base role is its code, a custom one has a token. */
function rolesOf(assigned: readonly string[], custom: readonly Role[]): RoleItem[] {
  const tokens = new Set(assigned)
  return roleItems(custom).filter((role) => (role.kind === 'base' ? tokens.has(role.key) : tokens.has(`CUSTOM:${role.key}`)))
}

/**
 * What one person may do: the permissions that their roles give them, in blocks, and the ones that were
 * given to them or denied apart from the roles.
 */
export function UserPermissions({ userId, assigned, custom, onChanged }: UserPermissionsProps) {
  const roles = rolesOf(assigned, custom)

  return (
    <div className="flex flex-col gap-6 border-t border-line pt-6">
      <section aria-labelledby="role-permissions-title" className="flex flex-col gap-3">
        <h3 id="role-permissions-title" className="font-semibold">
          Permisos de sus roles
        </h3>
        <p className="text-sm text-ink-soft">Lo que permite cada rol de la tabla de arriba, por servicio.</p>
        <PermissionBlocks
          roles={roles}
          emptyText="Esta persona no tiene roles, así que todavía no tiene permisos. Asigne uno en la tabla de arriba."
        />
      </section>

      <section aria-labelledby="direct-title" className="flex flex-col gap-3 border-t border-line pt-6">
        <h3 id="direct-title" className="font-semibold">
          Permisos de esta persona
        </h3>
        <p className="text-sm text-ink-soft">
          Para darle o quitarle un permiso sin cambiar sus roles. Una denegación prevalece sobre sus roles y sus permisos
          directos.
        </p>
        <DirectPermissions userId={userId} {...(onChanged && { onChanged })} />
      </section>
    </div>
  )
}
