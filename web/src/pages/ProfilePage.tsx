import { Link } from 'react-router'
import { useWorkspace } from '@/app/workspaceContext'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Card } from '@/components/atoms/Card'
import { RoleLabel } from '@/components/atoms/RoleLabel'
import { PageHeader } from '@/components/molecules/PageHeader'
import { messages } from '@/i18n/es-EC'
import { MyPermissions } from './MyPermissions'
import { usePageTitle } from './usePageTitle'

/** The token has no name or email, so the profile only shows what the session knows. */
export function ProfilePage() {
  const { claims, roles } = useWorkspace()
  const text = messages.profile
  usePageTitle(text.title)

  return (
    <>
      <PageHeader title={text.title} lead={text.lead} />
      <Card className="p-6">
        <dl className="grid gap-5">
          <div>
            <dt className="text-sm font-semibold text-ink-soft">{text.roles}</dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {roles.map((role) => (
                <RoleLabel key={role} role={role} />
              ))}
            </dd>
          </div>
          {claims.idp && (
            <div>
              <dt className="text-sm font-semibold text-ink-soft">{text.method}</dt>
              <dd>{claims.idp === 'propio' ? text.ownAccount : text.externalAccount}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm font-semibold text-ink-soft">{text.userId}</dt>
            <dd className="font-mono text-sm break-all">{claims.sub}</dd>
          </div>
        </dl>
      </Card>
      <MyPermissions />
      <div className="flex flex-wrap gap-3">
        {claims.idp === 'propio' && <Link to="/profile/password" className={buttonStyles('secondary')}>{messages.changePassword.title}</Link>}
        <Link to="/profile/email" className={buttonStyles('secondary')}>
          {text.changeEmail}
        </Link>
      </div>
    </>
  )
}
