import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import { useQuery } from '@/api/useQuery'
import { PageActions } from '@/app/PageActions'
import { useDetailCrumb } from '@/app/workspaceContext'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { ActionsMenu } from '@/components/molecules/ActionsMenu'
import { Alert } from '@/components/molecules/Alert'
import { Dialog } from '@/components/molecules/Dialog'
import { Field } from '@/components/molecules/Field'
import { DataTable } from '@/components/organisms/DataTable'
import { RecordSheet, RecordValue } from '@/components/templates/RecordSheet'
import { useToast } from '@/components/molecules/Toast'
import { usePageTitle } from '@/pages/usePageTitle'
import { deleteRole, listPermissions, listRoles } from '../identity/api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { PERMISSION_COLUMNS, PERMISSION_SEARCH } from './permissionTable'
import { RoleForm } from './RoleForm'
import { KIND_TEXTS, permissionRows, roleItems, type RoleItem } from './rolesData'

const LEADS = {
  base: 'Rol de la plataforma: no se puede cambiar. Cada permiso indica hasta dónde llega. «Acciones» permite duplicarlo en un rol propio.',
  custom: 'Rol de su institución. Nunca llega más lejos que los roles base. «Acciones» permite editarlo, duplicarlo o eliminarlo.',
}

const NOTES = {
  base: 'Los roles base son de la plataforma y no se pueden cambiar. Para partir de este, use «Duplicar» en «Acciones».',
  custom: 'Lo que se agregue o se quite alcanza a todas las personas que tienen este rol.',
}

interface DeleteDialogProps {
  role: RoleItem
  onClose: () => void
}

/** Deleting asks first: it cannot be undone. A role that somebody holds is not deleted. */
function DeleteDialog({ role, onClose }: DeleteDialogProps) {
  const api = useApi()
  const navigate = useNavigate()
  const toast = useToast()
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<Awaited<ReturnType<typeof deleteRole>> | null>(null)

  const remove = async () => {
    setSending(true)
    const answer = await deleteRole(api, role.key)
    setSending(false)
    if (!answer.ok) {
      setFailed(answer)
      return
    }
    toast({ message: 'Rol eliminado' })
    void navigate('/settings/roles')
  }

  return (
    <Dialog title={`Eliminar “${role.name}”`} footer={false} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p>El rol se elimina para siempre. Solo se puede eliminar si nadie lo tiene.</p>
        {failed && !failed.ok && (
          <FailureNotice
            failure={failed.failure}
            {...(failed.failure === 'conflict'
              ? { title: 'Alguien tiene este rol', body: 'Quíteselo primero a esas personas y vuelva a intentarlo.' }
              : {})}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="danger" disabled={sending} onClick={() => void remove()}>
            Eliminar rol
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

interface RoleSheetProps {
  role: RoleItem
  created: boolean
  onEdit: () => void
}

/** One role, on the base sheet: what it is in two columns and, in a tab, everything it allows. */
function RoleSheet({ role, created, onEdit }: RoleSheetProps) {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  const custom = role.kind === 'custom'
  const rows = permissionRows(role)
  const services = new Set(rows.map((row) => row.service)).size

  return (
    <>
      <PageActions>
        <ActionsMenu
          items={[
            ...(custom ? [{ id: 'edit', label: 'Editar', icon: Pencil, onSelect: onEdit }] : []),
            {
              id: 'duplicate',
              label: 'Duplicar',
              icon: Copy,
              // The new role starts with the permissions of this one, and the person may change them before saving.
              onSelect: () => void navigate('/settings/roles/new', { state: { copy: { name: role.name, permissions: role.permissions } } }),
            },
            ...(custom ? [{ id: 'delete', label: 'Eliminar', icon: Trash2, danger: true, onSelect: () => setDeleting(true) }] : []),
          ]}
        />
      </PageActions>

      {deleting && <DeleteDialog role={role} onClose={() => setDeleting(false)} />}

      {created && (
        <Alert tone="success" focus title={`Rol “${role.name}” creado`}>
          <p>Crear el rol no se lo concede a nadie.</p>
        </Alert>
      )}

      <RecordSheet
        title={role.name}
        lead={LEADS[role.kind]}
        fields={
          <>
            <Field label="Nombre">{role.name}</Field>
            <Field label="Tipo">
              <RecordValue>
                <Badge tone={role.kind === 'base' ? 'neutral' : 'brand'}>{KIND_TEXTS[role.kind]}</Badge>
              </RecordValue>
            </Field>
          </>
        }
        secondary={
          <>
            <Field label="Permisos">
              <RecordValue>{role.permissions.length}</RecordValue>
            </Field>
            <Field label="Servicios">
              <RecordValue>{services}</RecordValue>
            </Field>
          </>
        }
        tabsLabel="Ajustes del rol"
        tabs={[
          {
            id: 'permissions',
            label: 'Permisos',
            content: (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-ink-soft">{NOTES[role.kind]}</p>
                <DataTable
                  dense
                  caption={`Permisos de ${role.name}`}
                  columns={PERMISSION_COLUMNS}
                  rows={rows}
                  rowKey={(row) => row.id}
                  search={PERMISSION_SEARCH}
                  searchPlaceholder="Buscar un recurso o un permiso…"
                  emptyText="Este rol todavía no tiene permisos."
                  pageSize={200}
                  actions={
                    <Button variant="secondary" disabled={!custom} onClick={onEdit}>
                      <Plus className="size-4" aria-hidden="true" />
                      Agregar permiso
                    </Button>
                  }
                />
              </div>
            ),
          },
        ]}
      />
    </>
  )
}

/** One role: what it is and, in a tab, everything it allows. */
export default function RoleDetailPage() {
  const { roleId = '' } = useParams()
  const created = (useLocation().state as { created?: boolean } | null)?.created === true
  const api = useApi()
  const load = useCallback(() => listRoles(api), [api])
  const { result, reload } = useQuery(load)
  const role = result?.ok ? roleItems(result.data.roles).find((item) => item.key === roleId) : undefined
  usePageTitle(role?.name ?? 'Rol')
  useDetailCrumb(role?.name)

  if (!result) return <LoadingBlock label="Cargando el rol…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  if (!role) {
    return (
      <>
        <FailureNotice failure="not-found" title="Rol no encontrado" body="Su institución no tiene un rol con ese identificador." />
        <Link to="/settings/roles" className="text-brand underline">
          Volver a los roles
        </Link>
      </>
    )
  }
  return <Role key={role.key} role={role} created={created} onSaved={reload} />
}

/** The sheet of a role, or its edition. */
function Role({ role, created, onSaved }: { role: RoleItem; created: boolean; onSaved: () => void }) {
  const [editing, setEditing] = useState(false)
  if (!editing) return <RoleSheet role={role} created={created} onEdit={() => setEditing(true)} />
  return (
    <RoleEdition
      role={role}
      onClose={() => setEditing(false)}
      onSaved={() => {
        setEditing(false)
        onSaved()
      }}
    />
  )
}

function RoleEdition({ role, onClose, onSaved }: { role: RoleItem; onClose: () => void; onSaved: () => void }) {
  const api = useApi()
  const toast = useToast()
  const load = useCallback(() => listPermissions(api), [api])
  const { result, reload } = useQuery(load)

  if (!result) return <LoadingBlock label="Cargando el catálogo de permisos…" />
  if (!result.ok) return <FailureNotice failure={result.failure} onRetry={reload} />
  return (
    <RoleForm
      catalogue={result.data.permissions}
      role={{ id: role.key, name: role.name, permissions: role.permissions }}
      onCancel={onClose}
      onCreated={() => {
        toast({ message: 'Rol guardado' })
        onSaved()
      }}
    />
  )
}
