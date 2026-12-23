import { Redirect, useLocalSearchParams, type Href } from 'expo-router'
import { resolveDestination } from '@/navigation/apps'
import { AppScreen } from '@/screens/AppScreen'
import { Unavailable } from '@/screens/Notices'
import { Shell } from '@/screens/Shell'
import { useSessionContext } from '@/workspace/SessionContext'

/** Every address inside an application. The guard only decides what to show: the server authorizes. */
export default function ApplicationRoute() {
  const { ruta } = useLocalSearchParams<{ ruta: string[] }>()
  const { session, activeModules } = useSessionContext()
  if (!session) return <Redirect href={'/' as Href} />

  const destination = resolveDestination([ruta].flat(), session.role, activeModules)
  if (destination.kind === 'page') return <AppScreen app={destination.app} page={destination.page} />
  if (destination.kind === 'detail') {
    return <AppScreen app={destination.app} page={destination.page} detailId={destination.id} />
  }
  return (
    <Shell screenKey={destination.kind}>
      <Unavailable kind={destination.kind} />
    </Shell>
  )
}
