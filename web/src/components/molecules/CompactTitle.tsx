import { HelpHint } from './HelpHint'

/** The title of a list screen: one line, with the explanation behind a "?". */
export function CompactTitle({ title, help }: { title: string; help?: string }) {
  return (
    <div className="flex items-center gap-1">
      <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
      {help && <HelpHint text={help} />}
    </div>
  )
}
