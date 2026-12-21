import { CircleCheck, Clock, Download, Globe, Monitor, Smartphone, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { STATUS_LABEL, type AppId, type DownloadableApp } from './downloads'
import { WRAP } from './layout'
import { primaryLink } from './linkStyles'
import { SectionHeading } from './SectionHeading'

const ICONS: Record<AppId, LucideIcon> = {
  android: Smartphone,
  desktop: Monitor,
  web: Globe,
}

/** What the card of a download says when there is no address yet. The web always has one. */
const MISSING: Record<Exclude<AppId, 'web'>, string> = {
  android: 'Aún no hay un enlace para descargar el APK.',
  desktop: 'Aún no hay un enlace para descargar el instalador.',
}

function AppCard({ app }: { app: DownloadableApp }) {
  const Icon = ICONS[app.id]
  const available = app.status === 'available'
  return (
    <li
      className={`flex flex-col gap-3 rounded-card border bg-sheet p-6 ${available ? 'border-brand shadow-lg' : 'border-line'}`}
    >
      <div className="flex items-center justify-between gap-3">
        <Icon className="size-11 rounded-card bg-brand-soft p-2.5 text-brand" aria-hidden="true" />
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-xs font-bold ${available ? 'border-success bg-sheet text-success' :'border-line bg-canvas text-ink-soft'}`}
        >
          {available ? <CircleCheck className="size-3.5" aria-hidden="true" /> : <Clock className="size-3.5" aria-hidden="true" />}
          {STATUS_LABEL[app.status]}
        </span>
      </div>
      <div>
        <h3 className="text-xl font-bold text-logo-navy">{app.name}</h3>
        <p className="mt-1 font-semibold">{app.audience}</p>
        <p className="text-sm text-ink-soft">{app.requirement}</p>
      </div>
      <p className="flex-1 text-sm text-ink-soft">{app.note}</p>
      {app.action ? (
        <>
          {app.details.length > 0 && (
            <dl className="grid gap-1 rounded-control bg-canvas p-3 text-xs">
              {app.details.map(([name, value]) => (
                <div key={name}>
                  <dt className="font-bold">{name}</dt>
                  <dd className="break-all text-ink-soft">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {app.id === 'web' ? (
            // It goes to another screen of this same application, not to a file.
            <Link to={app.action.href} className={primaryLink}>
              {app.action.label}
            </Link>
          ) : (
            <a href={app.action.href} rel="noopener" className={primaryLink}>
              <Download className="size-4" aria-hidden="true" />
              {app.action.label}
            </a>
          )}
        </>
      ) : (
        <p className="rounded-control border border-dashed border-line bg-canvas px-3 py-2 text-sm text-ink-soft">
          {app.id !== 'web' && MISSING[app.id]}
        </p>
      )}
    </li>
  )
}

export function AppsSection({ apps }: { apps: readonly DownloadableApp[] }) {
  return (
    <section id="aplicaciones" aria-labelledby="aplicaciones-titulo" className="bg-sheet py-16 md:py-24">
      <div className={WRAP}>
        <SectionHeading
          id="aplicaciones-titulo"
          eyebrow="Descargas"
          title="Aplicaciones y descargas"
          lead="Una misma cuenta y los mismos nombres en todas. Aquí aparece cada descarga cuando se publica."
        />
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
          {apps.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </ul>
        {apps.some((app) => app.id !== 'web' && app.action) && (
          <p className="mt-6 max-w-prose text-sm text-ink-soft">
            Estos archivos se instalan fuera de una tienda: el sistema pedirá confirmar la instalación. Compare la suma
            SHA-256 antes de instalarlos.
          </p>
        )}
      </div>
    </section>
  )
}