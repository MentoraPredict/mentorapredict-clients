import type { UserItem } from '@mentorapredict/core/identity/api'
import { USER_FORM_VIEW } from '@mentorapredict/core/identity/userViews'
import { Archive, ArchiveRestore, Braces, Copy, KeyRound, Link2, Pencil, Plus, Trash2 } from 'lucide-react'
import { InitialsAvatar } from '@/components/atoms/InitialsAvatar'
import type { ActionItem } from '@/components/molecules/ActionsMenu'
import { Dialog } from '@/components/molecules/Dialog'
import { Field, FieldGroup } from '@/components/molecules/Field'
import { SmartButtons } from '@/components/molecules/SmartButtons'
import { StatusBar } from '@/components/molecules/StatusBar'
import { ViewMetadata } from '@/components/organisms/ViewMetadata'

const UNAVAILABLE = 'Aún no disponible: el servicio de identidad no tiene esta operación.'

/** The actions of the menu of one user. */
export function userActions({
  archived,
  debug,
  onLink,
  onRevoke,
  onMetadata,
}: {
  archived: boolean
  debug: boolean
  onLink: () => void
  onRevoke: () => void
  onMetadata: () => void
}): ActionItem[] {
  return [
    { id: 'link', label: 'Enlazar con Keycloak', icon: Link2, onSelect: onLink },
    { id: 'revoke', label: 'Revocar todas las sesiones', icon: KeyRound, onSelect: onRevoke },
    archived
      ? { id: 'archive', label: 'Restaurar usuario', icon: ArchiveRestore, unavailable: UNAVAILABLE }
      : { id: 'archive', label: 'Archivar usuario', icon: Archive, unavailable: UNAVAILABLE },
    { id: 'duplicate', label: 'Duplicar', icon: Copy, unavailable: UNAVAILABLE },
    ...(debug ? [{ id: 'metadata', label: 'Metadatos', icon: Braces, onSelect: onMetadata }] : []),
    { id: 'delete', label: 'Eliminar', icon: Trash2, danger: true, unavailable: UNAVAILABLE },
  ]
}

/** The strip on top of the sheet: the counters at the left and the state of the account at the right. */
export function UserStateBar({ linkState, archived, onLink }: { linkState: string; archived: boolean; onLink: () => void }) {
  return (
    <div className="flex flex-wrap items-stretch justify-between border-b border-line bg-canvas/60">
      <SmartButtons
        label="Resumen de la persona"
        buttons={[{ id: 'keycloak', label: 'Cuenta de Keycloak', status: linkState, icon: Link2, onClick: onLink }]}
      />
      {/* The ribbon covers the corner, so the state leaves it room. */}
      <div className={`flex items-center px-4 py-2 ${archived ? 'sm:mr-20' : ''}`}>
        <StatusBar
          label="Estado de la cuenta"
          steps={[
            { id: 'active', label: 'Activo' },
            { id: 'archived', label: 'Archivado' },
          ]}
          current={archived ? 'archived' : 'active'}
        />
      </div>
    </div>
  )
}

/** The picture of the person, with the button that changes it when the role may. */
export function UserPhoto({ name, picture, editable, onEdit }: { name: string; picture: string | undefined; editable: boolean; onEdit: () => void }) {
  const label = picture ? 'Cambiar la foto' : 'Agregar una foto'
  const Icon = picture ? Pencil : Plus
  return (
    <div className="relative shrink-0">
      <InitialsAvatar name={name} picture={picture || undefined} />
      {editable && (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={label}
          title={label}
          onClick={onEdit}
          className="absolute -right-1 -bottom-1 flex size-8 items-center justify-center rounded-full border-2 border-sheet bg-brand text-on-brand hover:bg-brand/90 after:absolute after:-inset-2"
        >
          <Icon className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

/** The technical data of the record, for who works with the debug mode on. */
export function UserMetadataDialog({ person, roles, onClose }: { person: UserItem; roles: readonly string[]; onClose: () => void }) {
  return (
    <Dialog title="Metadatos" onClose={onClose}>
      <FieldGroup>
        <Field label="Identificador">
          <span className="font-mono text-sm break-all">{person.userId}</span>
        </Field>
        <Field label="Usuario">
          <span className="font-mono text-sm">{person.username}</span>
        </Field>
        <Field label="Forma de ingreso">
          <span className="font-mono text-sm">{person.method}</span>
        </Field>
        <Field label="Activo">
          <span className="font-mono text-sm">{String(person.active)}</span>
        </Field>
        <Field label="Roles" empty="Ninguno">
          {roles.length > 0 ? <span className="font-mono text-sm break-all">{roles.join(', ')}</span> : undefined}
        </Field>
        <ViewMetadata viewId={USER_FORM_VIEW.id} />
      </FieldGroup>
    </Dialog>
  )
}
