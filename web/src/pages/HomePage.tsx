import { useWorkspace } from '@/app/workspaceContext'
import { Card } from '@/components/atoms/Card'
import { RoleLabel } from '@/components/atoms/RoleLabel'
import { Alert } from '@/components/molecules/Alert'
import { AppLauncher } from '@/components/organisms/AppLauncher'
import { messages } from '@/i18n/es-EC'
import { usePageTitle } from './usePageTitle'

export function HomePage() {
  const { activeRole, navigation } = useWorkspace()
  usePageTitle(messages.home.title)

  // Only the applications that have a screen: another one appears when its module adds it. The help
  // stays, because the home page has no other way to it.
  const applications = navigation.sections.filter((section) => section.id !== 'home' && (section.page || section.id === 'help'))

  return (
    <>
      <Card className="flex flex-col items-start gap-3 p-5">
        <h1 className="text-3xl font-bold">{messages.home.title}</h1>
        <RoleLabel role={activeRole} prefix={messages.home.activeRole} />
      </Card>
      {applications.every((section) => section.id === 'help') && (
        <Alert tone="info" title={messages.home.noApplications.title}>
          <p>{messages.home.noApplications.body}</p>
        </Alert>
      )}
      <AppLauncher sections={applications} />
    </>
  )
}
