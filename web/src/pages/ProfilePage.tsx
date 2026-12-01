import { useWorkspace } from '@/app/workspaceContext'
import { roleLabel } from '@/auth/roles'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

/** The token has no name or email, so the profile only shows what the session knows. */
export function ProfilePage() {
  const { claims, roles } = useWorkspace()
  const text = messages.profile
  usePageTitle(text.title)

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold">{text.title}</h1>
        <p className="text-ink-soft">{text.lead}</p>
      </div>
      <Card className="p-6">
        <dl className="grid gap-5">
          <div>
            <dt className="text-sm font-semibold text-ink-soft">{text.roles}</dt>
            <dd className="mt-2 flex flex-wrap gap-2">
              {roles.map((role) => (
                <Badge key={role} tone="brand">
                  {roleLabel(role)}
                </Badge>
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
    </>
  )
}
