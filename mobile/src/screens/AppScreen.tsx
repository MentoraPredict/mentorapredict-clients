import { useRouter, type Href } from 'expo-router'
import { AppTile } from '@/components/molecules/AppTile'
import { PageHeader } from '@/components/molecules/PageHeader'
import { BottomBar } from '@/components/organisms/BottomBar'
import { appPages, pageHref } from '@/navigation/apps'
import type { AppPage, Section } from '@/navigation/types'
import { ComingSoon } from './Notices'
import { Shell } from './Shell'

/** A screen inside an application, with the bottom bar of that application. */
export function AppScreen({ app, page }: { app: Section; page: AppPage }) {
  const router = useRouter()
  const pages = appPages(app)
  // Inside an application the options replace each other, so "back" returns to the applications.
  const open = (next: AppPage) => () => router.replace(pageHref(app, next) as Href)

  const footer = (
    <BottomBar
      appName={app.label}
      items={pages.map((item) => ({
        key: item.path,
        label: item.label,
        short: item.short,
        icon: item.icon,
        note: item.preview ? 'Vista preliminar' : undefined,
        active: item.path === page.path,
        onPress: open(item),
      }))}
      onApps={() => router.dismissTo('/' as Href)}
      onHelp={() => router.replace('/ayuda' as Href)}
    />
  )

  const Screen = page.screen
  // The first page of an application with several options lists them.
  const summary = !Screen && page.path === '' && pages.length > 1

  return (
    <Shell screenKey={`${app.path}/${page.path}`} footer={footer}>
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
