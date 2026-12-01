import { NavItem } from '@/components/molecules/NavItem'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'

export function SideNav({ sections }: { sections: Section[] }) {
  return (
    <nav
      aria-label={messages.nav.main}
      className="sticky top-15 hidden h-[calc(100dvh-3.75rem)] w-64 shrink-0 overflow-y-auto border-r border-line bg-sheet p-3 md:block"
    >
      <ul className="flex flex-col gap-1">
        {sections.map((section) => (
          <li key={section.id}>
            <NavItem section={section} />
          </li>
        ))}
      </ul>
    </nav>
  )
}
