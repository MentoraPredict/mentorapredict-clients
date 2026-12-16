import {
  getUserKeycloakAccount,
  listRoles,
  listUsers,
  readUserRoles,
  userHistoryPath,
  type Role,
  type UserItem,
} from '@mentorapredict/core/identity/api'
import { USER_FORM_VIEW, USER_MODEL } from '@mentorapredict/core/identity/userViews'
import { useCallback, useId, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { PageActions } from '@/app/PageActions'
import { useDetailCrumb, useWorkspace } from '@/app/workspaceContext'
import { Card } from '@/components/atoms/Card'
import { ActionsMenu } from '@/components/molecules/ActionsMenu'
import { Alert } from '@/components/molecules/Alert'
import { Dialog } from '@/components/molecules/Dialog'
import { FieldGroup } from '@/components/molecules/Field'
import { Ribbon } from '@/components/molecules/Ribbon'
import { SaveButtons } from '@/components/molecules/SaveButtons'
import { Tabs } from '@/components/molecules/Tabs'
import { FormFields, viewTabs, type Slot } from '@/components/organisms/FormFields'
import { RecordHistory } from '@/components/organisms/RecordHistory'
import { usePageTitle } from '@/pages/usePageTitle'
import { registeredSlots, registeredWidgets } from '@/views/registries'
import { useFormView } from '@/views/ViewsContext'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { UserLink } from '../keycloak-links/UserLink'
import { RevokeSessions } from '../sessions/RevokeSessions'
import { RoleChangeNotices } from '../user-roles/RoleChangeNotices'
import { UserRoles } from '../user-roles/UserRoles'
import { useRoleChanges } from '../user-roles/useRoleChanges'
import { PhotoDialog } from './PhotoDialog'
import { editableFields, type UserField } from './userFields'
import { useProfileChanges } from './useProfileChanges'
import { userActions, UserMetadataDialog, UserPhoto, UserStateBar } from './UserDetailParts'
import { UserPermissions } from './UserPermissions'
import { BasicUser } from './BasicUser'
import { listingUnavailable } from './userListing'

interface Data {
  user: UserItem
  assigned: string[]
  custom: Role[]
}

const PROFILE_FAILURES: Partial<Record<string, { title: string; body: string }>> = {
  invalid: { title: 'Revise los datos', body: 'El servicio no aceptó el nombre ni la foto. Corríjalos e intente de nuevo.' },
  'not-found': {
    title: 'No se pudieron guardar los datos',
    body: 'El usuario ya no existe, o el servicio todavía no permite cambiar estos datos.',
  },
}

/** What the counter of Keycloak says while and after the service is asked. */
function linkStateText(link: Awaited<ReturnType<typeof getUserKeycloakAccount>> | null | undefined): string {
  if (!link) return 'Consultando…'
  if (link.ok) return link.data.found ? 'Enlazada' : 'Cuenta perdida'
  return link.failure === 'not-found' ? 'Sin enlazar' : 'No disponible'
}

/**
 * The form of one user, as in Odoo. In front of the breadcrumbs: "Guardar" and "Descartar" when there is
 * something to save, and the menu of actions. Below: one sheet with the state, the counters, the data in
 * two columns (the ones that the role may change are inputs) and the parts of the record in tabs. The
 * history goes after it.
 */
function Detail({ user, assigned, custom }: Data) {
  const api = useApi()
  const { activeRole, debug } = useWorkspace()
  const [person, setPerson] = useState(user)
  const [linking, setLinking] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const [metadata, setMetadata] = useState(false)
  // Grows with every change, so that the history is read again.
  const [changes, setChanges] = useState(0)
  const changed = () => setChanges((count) => count + 1)
  const [tab, setTab] = useState('roles')
  const [photo, setPhoto] = useState(false)
  const editor = useRoleChanges({ userId: person.userId, assigned, custom, onSaved: changed })
  const profile = useProfileChanges(person, (saved) => {
    setPerson(saved)
    changed()
  })
  const roles = editor.assigned
  // The service only knows if an account is active; an account that is not active is shown as archived.
  const archived = !person.active
  const canEdit = editableFields(activeRole)
  const idPrefix = useId()
  // The data and the tabs come from the view `identity.user.form`, which a module can extend.
  const view = useFormView(USER_FORM_VIEW.id)?.view ?? USER_FORM_VIEW

  const loadLink = useCallback(() => getUserKeycloakAccount(api, person.userId), [api, person.userId])
  const { result: link } = useQuery(loadLink)
  const linkState = linkStateText(link)

  const dirty = editor.changed || profile.dirty
  const saveAll = async () => {
    if (!(await profile.save())) return
    if (editor.changed) editor.save()
  }

  // What the person sees in the fields: the saved data, with the changes in progress over it.
  const record = { ...person, ...profile.draft }
  const fieldsOf = {
    fields: USER_MODEL.fields,
    record,
    editable: canEdit,
    errors: profile.errors,
    disabled: profile.sending,
    onChange: (name: string, value: string) => profile.change(name as UserField, value),
    widgets: registeredWidgets(),
    idPrefix,
  }
  // The parts of the sheet that have logic of their own are drawn by the screen, and the view says where.
  const slots: Record<string, Slot> = {
    ...registeredSlots(),
    'user.roles': () => (
      <>
        <Alert tone="info" title="Estas asignaciones todavía no cambian el ingreso">
          <p>
            Se guardan en el servicio de identidad. Mientras Keycloak emita los tokens, no cambian lo que la persona ve al
            ingresar.
          </p>
        </Alert>
        <UserRoles changes={editor} />
      </>
    ),
    'user.permissions': () => <UserPermissions userId={person.userId} assigned={roles} custom={custom} onChanged={changed} />,
    'user.sessions': () => (
      <RevokeSessions
        userId={person.userId}
        name={person.name}
        confirming={revoking}
        onConfirmingChange={setRevoking}
        onChanged={changed}
      />
    ),
  }

  return (
    <RecordHistory key={person.userId} path={userHistoryPath(person.userId)} version={changes}>
      <PageActions>
        <SaveButtons
          dirty={dirty}
          sending={editor.sending || profile.sending}
          disabled={editor.confirming}
          onSave={() => void saveAll()}
          onDiscard={() => {
            editor.discard()
            profile.discard()
          }}
        />
        <ActionsMenu
          items={userActions({
            archived,
            debug,
            onLink: () => setLinking(true),
            onRevoke: () => {
              setTab('sessions')
              setRevoking(true)
            },
            onMetadata: () => setMetadata(true),
          })}
        />
      </PageActions>

      <div className="flex flex-col gap-4">
        {profile.failed && (
          <FailureNotice
            failure={profile.failed.failure}
            {...PROFILE_FAILURES[profile.failed.failure]}
            onRetry={() => void saveAll()}
            retryLabel="Repetir la solicitud"
          />
        )}
        <RoleChangeNotices changes={editor} />

        <Card className="relative overflow-hidden">
          {archived && <Ribbon>Archivado</Ribbon>}
          <UserStateBar linkState={linkState} archived={archived} onLink={() => setLinking(true)} />

          <div className="flex flex-col gap-6 p-6">
            <div className="flex min-w-0 items-center gap-4">
              <UserPhoto name={person.name} picture={profile.draft.picture} editable={canEdit.has('picture')} onEdit={() => setPhoto(true)} />
              <h1 className="min-w-0 text-2xl font-bold break-words">{person.name}</h1>
            </div>
            <div className="grid gap-x-12 lg:grid-cols-2">
              <FieldGroup>
                <FormFields nodes={view.areas.left} {...fieldsOf} />
              </FieldGroup>
              <FieldGroup>
                <FormFields nodes={view.areas.right} {...fieldsOf} />
              </FieldGroup>
            </div>
          </div>

          <Tabs
            label="Datos del usuario"
            value={tab}
            onValueChange={setTab}
            tabs={viewTabs(view.areas.tabs, { ...fieldsOf, slots })}
          />
        </Card>
      </div>

      {photo && (
        <PhotoDialog
          name={person.name}
          current={profile.draft.picture}
          onApply={(picture) => profile.change('picture', picture)}
          onClose={() => setPhoto(false)}
        />
      )}

      {metadata && <UserMetadataDialog person={person} roles={roles} onClose={() => setMetadata(false)} />}

      {linking && (
        <Dialog title="Enlazar con Keycloak" size="lg" onClose={() => setLinking(false)}>
          <p className="mb-4 text-sm text-ink-soft">
            Para quien ya tiene una cuenta en Keycloak: al enlazarla ingresa con ella y recibe sus roles de aquí. Nunca se
            enlaza solo porque coincida el correo.
          </p>
          <UserLink userId={person.userId} label={person.username} framed={false} onChanged={changed} />
        </Dialog>
      )}
    </RecordHistory>
  )
}

/** What the service gave: the data of the person, or only the account when it cannot list the users. */
type Loaded = { full: Data } | { basic: { assigned: string[]; custom: Data['custom'] } }

/** One account of the institution. */
export default function UserDetailPage() {
  const { userId = '' } = useParams()
  const [params] = useSearchParams()
  const username = params.get('username')
  const api = useApi()
  const load = useCallback(async (): Promise<ApiResult<Loaded>> => {
    const [users, roles, custom] = await Promise.all([listUsers(api), readUserRoles(api, userId), listRoles(api)])
    if (!roles.ok) return roles
    if (!custom.ok) return custom
    if (!users.ok) {
      if (!listingUnavailable(users.failure)) return users
      return { ok: true, status: 200, data: { basic: { assigned: roles.data.roles, custom: custom.data.roles } } }
    }
    const user = users.data.users.find((item) => item.userId === userId)
    if (!user) return { ok: false, failure: 'not-found', body: null }
    return { ok: true, status: 200, data: { full: { user, assigned: roles.data.roles, custom: custom.data.roles } } }
  }, [api, userId])
  const { result, reload } = useQuery(load)
  const name = result?.ok ? ('full' in result.data ? result.data.full.user.name : (username ?? undefined)) : undefined
  usePageTitle(name ?? 'Usuario')
  useDetailCrumb(name)

  if (!result) return <LoadingBlock label="Cargando el usuario…" />
  if (!result.ok) {
    return (
      <>
        <FailureNotice
          failure={result.failure}
          {...(result.failure === 'not-found' && {
            title: 'Usuario no encontrado',
            body: 'Su institución no tiene un usuario con ese identificador.',
          })}
          onRetry={reload}
        />
        <Link to="/users" className="text-brand underline">
          Volver a los usuarios
        </Link>
      </>
    )
  }
  if ('basic' in result.data) return <BasicUser key={userId} userId={userId} username={username} {...result.data.basic} />
  return <Detail key={result.data.full.user.userId} {...result.data.full} />
}
