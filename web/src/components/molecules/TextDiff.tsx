import { diffLines, diffStats } from '@mentorapredict/core/orm/textDiff'

interface TextDiffProps {
  before: string
  after: string
  /** Names the list for a screen reader. */
  label: string
  /** What the red lines are, and what the green ones are. */
  removedMeans?: string
  addedMeans?: string
}

const STYLES = {
  same: 'text-ink',
  added: 'bg-success-soft text-success',
  removed: 'bg-danger-soft text-danger',
} as const

const MARKS = { same: ' ', added: '+', removed: '−' } as const

/**
 * Two texts one over the other, line by line: what is only in the first in red with a "−", and what is only
 * in the second in green with a "+". The color is never the only sign: every line has its mark and a hidden
 * word for who uses a screen reader.
 */
export function TextDiff({ before, after, label, removedMeans = 'Se quita', addedMeans = 'Se agrega' }: TextDiffProps) {
  const lines = diffLines(before, after)
  const { added, removed } = diffStats(lines)
  const equal = added === 0 && removed === 0

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-sm font-semibold" role="status">
        {equal ? 'Los dos textos son iguales.' : `En rojo (${removedMeans.toLowerCase()}): ${removed}. En verde (${addedMeans.toLowerCase()}): ${added}.`}
      </p>
      <div role="group" aria-label={label} className="max-h-96 max-w-full overflow-auto rounded-control border border-line bg-sheet font-mono text-sm">
        <div className="min-w-max">
          {lines.map((line, index) => {
            const text = line.text === '' ? '\u00a0' : line.text
            return (
              <div key={index} className={`flex gap-2 px-2 ${STYLES[line.kind]}`}>
                <span aria-hidden="true" className="w-4 shrink-0 text-center select-none">
                  {MARKS[line.kind]}
                </span>
                {line.kind === 'same' ? (
                  <span className="whitespace-pre">{text}</span>
                ) : line.kind === 'added' ? (
                  <ins className="whitespace-pre no-underline">
                    <span className="sr-only">{addedMeans}: </span>
                    {text}
                  </ins>
                ) : (
                  <del className="whitespace-pre no-underline">
                    <span className="sr-only">{removedMeans}: </span>
                    {text}
                  </del>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
