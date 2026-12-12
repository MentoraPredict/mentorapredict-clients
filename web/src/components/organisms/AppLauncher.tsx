import { useId } from 'react'
import { AppTile } from '@/components/molecules/AppTile'
import { messages } from '@/i18n/es-EC'
import type { Section } from '@/navigation/types'

export function AppLauncher({ sections }: { sections: Section[] }) {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h2 id={headingId} className="text-xl font-bold">
        {messages.home.apps}
      </h2>
      {sections.length === 0 ? (
        <p className="text-ink-soft">{messages.home.empty}</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4">
          {sections.map((section) => (
            <li key={section.id}>
              <AppTile section={section} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
