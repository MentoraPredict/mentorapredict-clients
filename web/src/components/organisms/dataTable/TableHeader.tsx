import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CompactTitle } from '@/components/molecules/CompactTitle'
import { HelpHint } from '@/components/molecules/HelpHint'

interface HeaderProps {
  title?: string | undefined
  help?: string | undefined
  searchBar: ReactNode
  actions?: ReactNode
}

/** For a screen that lends a place in front of its breadcrumbs: the search and the "?" go there. */
export function HostedHeader({ title, help, searchBar, actions, host }: HeaderProps & { host: HTMLElement | null }) {
  return (
    <>
      {title && <h1 className="sr-only">{title}</h1>}
      {host &&
        (searchBar || help) &&
        createPortal(
          <div className="flex min-w-0 flex-[1_1_20rem] items-center gap-1 sm:max-w-xl">
            {searchBar}
            {help && <HelpHint text={help} align="right" />}
          </div>,
          host,
        )}
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </>
  )
}

/** The strip inside the table with the title, the search and the buttons. */
export function CardHeader({ title, help, searchBar, actions }: HeaderProps) {
  if (!title && !searchBar && !actions) return null
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line p-4">
      {title && <CompactTitle title={title} {...(help ? { help } : {})} />}
      {searchBar}
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
