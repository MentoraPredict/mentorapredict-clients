import { useRouter, type Href } from 'expo-router'
import { AppTile } from '@/components/molecules/AppTile'
import { PageHeader } from '@/components/molecules/PageHeader'
import { SideRail } from '@/components/organisms/SideRail'
import { accountApp, appPages, pageHref } from '@/navigation/apps'
import type { AppPage, Section } from '@/navigation/types'
import { ComingSoon } from './Notices'
import { Shell } from './Shell'
import { useSession } from '@/workspace/SessionContext'

/** A screen inside an application, with the side rail of its options when it has more than one. */
export function AppScreen({ app, page }: { app: Section; page: AppPage }) {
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
          active: item.path === page.path,
          onPress: open(item),
        }))}
      />
    ) : undefined

  // The account and the help are reached from "Más".
  const tab = app.path === accountApp.path || app.id === 'help' ? 'more' : undefined

  const trail = page.path ? [{ label: app.label, href: `/${app.path}` }, { label: page.label }] : [{ label: app.label }]

  const Screen = page.screen
  // The first page of an application with several options lists them.
  const summary = !Screen && page.path === '' && pages.length > 1

  return (
    <Shell screenKey={`${app.path}/${page.path}`} tab={tab} trail={trail} side={side}>
      {Screen ? (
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
