import { useWorkspace } from '@/app/workspaceContext'
import { roleLabel } from '@/auth/roles'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { AppLauncher } from '@/components/organisms/AppLauncher'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

export function HomePage() {
  const { activeRole, navigation } = useWorkspace()
  usePageTitle(messages.home.title)

  return (
    <>
      <Card className="flex flex-col items-start gap-3 p-5">
        <h1 className="text-3xl font-bold">{messages.home.title}</h1>
        <Badge tone="brand">
          {messages.home.activeRole}: {roleLabel(activeRole)}
        </Badge>
      </Card>
      <AppLauncher sections={navigation.sections.filter((section) => section.id !== 'home')} />
    </>
  )
}
