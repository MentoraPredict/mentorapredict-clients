import { SearchX, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router'
import { buttonStyles } from '@/components/atoms/buttonStyles'
import { Card } from '@/components/atoms/Card'
import { StateMessage } from '@/components/molecules/StateMessage'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

function HomeLink() {
  return (
    <Link to="/" className={buttonStyles('primary')}>
      {messages.actions.goHome}
    </Link>
  )
}

export function ForbiddenPage({ allowedByOtherRole }: { allowedByOtherRole: boolean }) {
  const { title, body, otherRole } = messages.forbidden
  usePageTitle(title)
  return (
    <Card className="p-8">
      <StateMessage
        icon={ShieldAlert}
        tone="warning"
        title={title}
        body={allowedByOtherRole ? `${body} ${otherRole}` : body}
      >
        <HomeLink />
      </StateMessage>
    </Card>
  )
}

export function NotFoundPage() {
  usePageTitle(messages.notFound.title)
  return (
    <Card className="p-8">
      <StateMessage icon={SearchX} {...messages.notFound}>
        <HomeLink />
      </StateMessage>
    </Card>
  )
}
