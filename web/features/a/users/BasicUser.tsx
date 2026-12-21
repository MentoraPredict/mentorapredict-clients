import { userHistoryPath, type Role } from '@mentorapredict/core/identity/api'
import { useState } from 'react'
import { PageActions } from '@/app/PageActions'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SaveButtons } from '@/components/molecules/SaveButtons'
import { RecordHistory } from '@/components/organisms/RecordHistory'
import { UserLink } from '../keycloak-links/UserLink'
import { RevokeSessions } from '../sessions/RevokeSessions'
import { RoleChangeNotices } from '../user-roles/RoleChangeNotices'
import { UserRoles } from '../user-roles/UserRoles'
import { useRoleChanges } from '../user-roles/useRoleChanges'
import { UserPermissions } from './UserPermissions'

interface BasicUserProps {
  userId: string
  /** Known when the person arrived from the search by user name. */
  username: string | null
  assigned: readonly string[]
  custom: readonly Role[]
}

/**
 * What can be managed of a user by its identifier alone, while the service does not give their data:
 * roles, permissions, the link with Keycloak, the sessions and the history.
 */
export function BasicUser({ userId, username, assigned, custom }: BasicUserProps) {
  const [changes, setChanges] = useState(0)
  const changed = () => setChanges((count) => count + 1)
  const [revoking, setRevoking] = useState(false)
  const editor = useRoleChanges({ userId, assigned: [...assigned], custom: [...custom], onSaved: changed })
  const name = username ?? userId

  return (
    <RecordHistory path={userHistoryPath(userId)} version={changes}>
      <PageActions>
        <SaveButtons
          dirty={editor.changed}
          sending={editor.sending}
          disabled={editor.confirming}
          onSave={() => editor.save()}
          onDiscard={() => editor.discard()}
        />
      </PageActions>
      <div className="flex flex-col gap-4">
        <PageHeader title={name} lead="El servicio de identidad todavía no entrega los datos de la persona, solo su cuenta." />
        <RoleChangeNotices changes={editor} />
        <Card className="flex flex-col gap-4 p-6">
          <h2 className="font-semibold">Roles y permisos</h2>
          <UserRoles changes={editor} />
          <UserPermissions userId={userId} assigned={editor.assigned} custom={custom} onChanged={changed} />
        </Card>
        <Card className="flex flex-col gap-4 p-6">
          <h2 className="font-semibold">Cuenta de Keycloak</h2>
          <UserLink userId={userId} label={name} framed={false} onChanged={changed} />
        </Card>
        <Card className="flex flex-col items-start gap-4 p-6">
          <h2 className="font-semibold">Sesiones</h2>
          {!revoking && (
            <Button variant="secondary" onClick={() => setRevoking(true)}>
              Revocar todas las sesiones
            </Button>
          )}
          {revoking && (
            <RevokeSessions userId={userId} name={name} confirming onConfirmingChange={setRevoking} onChanged={changed} />
          )}
        </Card>
      </div>
    </RecordHistory>
  )
}
