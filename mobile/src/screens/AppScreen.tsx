import { useRouter, type Href } from 'expo-router'
import { AppTile } from '@/components/molecules/AppTile'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SideRail } from '@/components/organisms/SideRail'
import { accountApp, appPages, pageHref } from '@/navigation/apps'
import type { AppPage, Section } from '@/navigation/types'
import { ComingSoon } from './Notices'
import { Shell } from './Shell'
import { useSession } from '@/workspace/SessionContext'

interface AppScreenProps {
  app: Section
  page: AppPage
  /** Set when a detail route of the root page is open. */
  detailId?: string
}

/** A screen inside an application, with the side rail of its options when it has more than one. */
export function AppScreen({ app, page, detailId }: AppScreenProps) {
  const router = useRouter()
  const { claims } = useSession()
  const pages = appPages(app).filter((item) => app.path !== 'perfil' || item.path !== 'contrasena' || claims.idp === 'propio')
  // Inside an application the options replace each other, so "back" returns to the applications.
  const open = (next: AppPage) => () => router.replace(pageHref(app, next) as Href)

  const side =
    pages.length > 1 ? (
      <SideRail
        appName={app.label}
        items={pages.map((item) => ({
          key: item.path,
          label: item.label,
          icon: item.icon,
          note: item.preview ? 'Vista preliminar' : undefined,
          active: item.path === page.path && !detailId,
          onPress: open(item),
        }))}
      />
    ) : undefined

  // The account and the help are reached from "Más".
  const tab = app.path === accountApp.path || app.id === 'help' ? 'more' : undefined

  const trail = detailId
    ? [{ label: app.label, href: `/${app.path}` }, { label: 'Detalle' }]
    : page.path
      ? [{ label: app.label, href: `/${app.path}` }, { label: page.label }]
      : [{ label: app.label }]

  const Screen = page.screen
  const Detail = page.detail
  // The first page of an application with several options lists them.
  const summary = !Screen && page.path === '' && pages.length > 1

  return (
    <Shell screenKey={detailId ? `${app.path}/${detailId}` : `${app.path}/${page.path}`} tab={tab} trail={trail} side={side}>
      {detailId && Detail ? (
        <Detail id={detailId} />
      ) : Screen ? (
        <Screen />
      ) : summary ? (
        <>
          <PageHeader title={app.label} lead={app.description} />
          {pages.slice(1).map((item) => (
            <AppTile
              key={item.path}
              label={item.label}
              description={item.description}
              icon={item.icon}
              note={item.preview ? 'Vista preliminar' : undefined}
              onPress={open(item)}
            />
          ))}
        </>
      ) : (
        <ComingSoon title={app.label} />
      )}
    </Shell>
  )
}
