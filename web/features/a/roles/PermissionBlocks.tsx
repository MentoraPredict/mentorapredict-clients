import { Badge } from '@/components/atoms/Badge'
import { permissionRows, type PermissionRow, type RoleItem } from './rolesData'

interface PermissionBlocksProps {
  roles: readonly RoleItem[]
  /** What to say when the list has no roles at all. */
  emptyText: string
}

/** The rows of a role, by service, as the table of one role shows them but in a block. */
function byService(rows: readonly PermissionRow[]): [string, PermissionRow[]][] {
  const services = new Map<string, PermissionRow[]>()
  for (const row of rows) services.set(row.service, [...(services.get(row.service) ?? []), row])
  return [...services]
}

/** One role in its own card: its name, its type and how many permissions it has, and below them what it allows by service. */
function RoleCard({ role }: { role: RoleItem }) {
  const groups = byService(permissionRows(role))
  return (
    <details open className="rounded-card border border-line bg-sheet shadow-sm">
      <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-2 font-semibold">
        {role.name}
        <span className="flex flex-wrap items-center gap-2">
          <Badge tone={role.kind === 'base' ? 'neutral' : 'brand'}>{role.kind === 'base' ? 'Base' : 'Personalizado'}</Badge>
          <Badge tone="neutral">{role.permissions.length === 1 ? '1 permiso' : `${role.permissions.length} permisos`}</Badge>
        </span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-line px-4 py-4">
        {groups.length === 0 && <p className="text-ink-soft">Este rol todavía no tiene permisos.</p>}
        {groups.map(([service, rows]) => (
          <section key={service} aria-label={`${service} en ${role.name}`}>
            <p className="text-sm font-semibold text-ink-soft">{service}</p>
            <ul className="mt-1 flex flex-col divide-y divide-line">
              {rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                  <span className="font-semibold">{row.resource}</span>
                  <ul aria-label={`Permisos sobre ${row.resource} en ${role.name}`} className="flex flex-wrap gap-1.5">
                    {row.actions.map((action) => (
                      <li key={action}>
                        <Badge tone="brand">{action}</Badge>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  )
}

/**
 * What the roles of one person allow, with one card for each role: the roles of the platform first and, after
 * them, the ones that the institution made. Every card is open and may be closed to read the next one.
 */
export function PermissionBlocks({ roles, emptyText }: PermissionBlocksProps) {
  if (roles.length === 0) return <p className="text-ink-soft">{emptyText}</p>
  return (
    <div className="flex flex-col gap-3">
      {roles.map((role) => (
        <RoleCard key={role.key} role={role} />
      ))}
    </div>
  )
}
