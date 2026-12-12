import type { ReactNode, Ref } from 'react'
import { messages } from '@/i18n/es-EC'

interface AppShellTemplateProps {
  header: ReactNode
  sideNav: ReactNode
  bottomNav: ReactNode
  banner?: ReactNode
  mainRef?: Ref<HTMLElement>
  children: ReactNode
}

export function AppShellTemplate({ header, sideNav, bottomNav, banner, mainRef, children }: AppShellTemplateProps) {
  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-sheet focus:p-3"
      >
        {messages.skipToContent}
      </a>
      {header}
      {banner}
      <div className="flex">
        {sideNav}
        <main
          id="content"
          ref={mainRef}
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 pt-6 pb-24 focus:outline-none sm:px-6 md:pb-10"
        >
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6">{children}</div>
        </main>
      </div>
      {bottomNav}
    </>
  )
}
