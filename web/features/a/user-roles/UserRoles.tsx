import { Plus, Trash2, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { isBaseRole } from '@/auth/roles'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { IconButton } from '@/components/atoms/IconButton'
import { Select } from '@/components/atoms/Select'
import { DataTable, type Column } from '@/components/organisms/DataTable'
import type { RoleChanges, RoleRow } from './useRoleChanges'


/**
 * The roles of one user, as a table that is always ready to change. "Nuevo" adds a row with the list of
 * roles inside it; "Quitar" marks a role to remove. Nothing is sent until the screen's "Guardar", which
 * appears when there is something to save.
 */
export function UserRoles({ changes }: { changes: RoleChanges }) {
  const { rows, sending, nameOf, optionsFor } = changes
  const box = useRef<HTMLDivElement>(null)
  // Grows with every "Nuevo", so that the focus moves once for each one.
  const [focusNew, setFocusNew] = useState(0)

  // After "Nuevo", the focus goes to the list of the new row.
  useEffect(() => {
    if (focusNew === 0) return
    const lists = box.current?.querySelectorAll<HTMLElement>('select[data-new-role]')
    lists?.item(lists.length - 1)?.focus()
  }, [focusNew])

  const columns: readonly Column<RoleRow>[] = [
    {
      id: 'role',
      label: 'Rol',
      cell: (row) => {
        if (row.kind !== 'new') {
          return (
            <>
              <span className={row.kind === 'removing' ? 'text-ink-soft line-through' : 'font-semibold'}>{nameOf(row.code)}</span>
              {row.kind === 'removing' && (
                <span className="ml-2">
                  <Badge>Se retirará</Badge>
                </span>
              )}
            </>
          )
        }
        return (
          <span className="flex flex-wrap items-center gap-2">
            <Select
              data-new-role
              size="sm"
              aria-label="Rol de la fila nueva"
              value={row.code}
              disabled={sending}
              onChange={(event) => changes.choose(row.index, event.target.value)}
              className="w-full max-w-72"
            >
              <option value="">Elija un rol</option>
              {optionsFor(row.index).map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </Select>
          </span>
        )
      },
    },
    {
      id: 'kind',
      label: 'Tipo',
      cell: (row) => (row.code ? (isBaseRole(row.code) ? 'Base' : 'Personalizado') : <span className="text-ink-soft">—</span>),
    },
    {
      id: 'action',
      label: 'Acción',
      className: 'w-24',
      cell: (row) =>
        row.kind === 'new' ? (
          <IconButton
            tone="danger"
            disabled={sending}
            label={row.code ? `Quitar ${nameOf(row.code)}` : 'Quitar la fila nueva'}
            onClick={() => changes.dropRow(row.index)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </IconButton>
        ) : row.kind === 'removing' ? (
          <IconButton disabled={sending} label={`Deshacer ${nameOf(row.code)}`} onClick={() => changes.toggleRemoval(row.code)}>
            <Undo2 className="size-4" aria-hidden="true" />
          </IconButton>
        ) : (
          <IconButton tone="danger" disabled={sending} label={`Quitar ${nameOf(row.code)}`} onClick={() => changes.toggleRemoval(row.code)}>
            <Trash2 className="size-4" aria-hidden="true" />
          </IconButton>
        ),
    },
  ]

  return (
    <div ref={box} className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button
          variant="secondary"
          disabled={sending}
          onClick={() => {
            changes.addRow()
            setFocusNew((count) => count + 1)
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nuevo
        </Button>
      </div>
      <DataTable
        caption="Roles asignados"
        dense
        columns={columns}
        rows={rows}
        rowKey={(row) => row.key}
        emptyText="Este usuario no tiene roles asignados en el servicio de identidad."
        emptyHelp="Pulse «Nuevo» para asignarle el primero."
      />
    </div>
  )
}
