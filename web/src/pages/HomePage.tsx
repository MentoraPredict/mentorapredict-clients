import { useWorkspace } from '@/app/workspaceContext'
import { Card } from '@/components/atoms/Card'
import { RoleLabel } from '@/components/atoms/RoleLabel'
import { Alert } from '@/components/molecules/Alert'
import { AppLauncher } from '@/components/organisms/AppLauncher'
import { messages } from '@/i18n/es-EC'
import { greetingFor } from './greeting'
import { usePageTitle } from './usePageTitle'

export function HomePage() {
  const { activeRole, claims, navigation } = useWorkspace()
  usePageTitle(messages.home.title)

  // Only the applications that have a screen: another one appears when its module adds it. The help
  // stays, because the home page has no other way to it.
  const applications = navigation.sections.filter((section) => section.id !== 'home' && (section.page || section.id === 'help'))
  const hello = greetingFor(new Date().getHours())

  // The institution and the way to change the role are already in the header of the application.
  return (
    <>
      <Card className="flex flex-col items-start gap-3 p-5">
        <h1 className="text-2xl font-bold sm:text-3xl">{claims.name ? `${hello}, ${claims.name}` : hello}</h1>
        <RoleLabel role={activeRole} />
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
