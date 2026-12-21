import { House } from 'lucide-react'
import { Link } from 'react-router'
import { messages } from '@/i18n/es-EC'
import type { Crumb } from '@/navigation/breadcrumbs'

/** Chained arrows. The home is a house, and on small screens the middle levels are only "…". */
export function Breadcrumbs({ crumbs }: { crumbs: readonly Crumb[] }) {
  return (
    <nav aria-label={messages.nav.breadcrumbs} className="min-w-0">
      <ol className="crumbs">
        <li>
          <Link to="/" aria-label={messages.home.title}>
            <span>
              <House className="size-3.5" aria-hidden="true" />
            </span>
          </Link>
        </li>
        {crumbs.map((crumb, index) => {
          const middle = index < crumbs.length - 1
          return (
            <li key={crumb.label} className={crumb.to ? '' : 'min-w-0'}>
              {crumb.to ? (
                <Link to={crumb.to}>
                  <span>
                    {middle && (
                      <span aria-hidden="true" className="sm:hidden">
                        …
                      </span>
                    )}
                    <span className={middle ? 'max-sm:sr-only' : ''}>{crumb.label}</span>
                  </span>
                </Link>
              ) : (
                <span aria-current="page">
                  <span className="truncate">{crumb.label}</span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
