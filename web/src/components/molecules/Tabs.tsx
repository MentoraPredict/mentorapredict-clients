import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export interface Tab {
  id: string
  label: string
  content: ReactNode
}

interface TabsProps {
  /** Names the group of tabs for people who use a screen reader. */
  label: string
  tabs: readonly Tab[]
  /** The chosen tab, when the screen needs to change it (for example, from a smart button). */
  value?: string
  onValueChange?: (id: string) => void
}

/**
 * Tabs of one record, as in the form of Odoo, meant to fill the width of its sheet: a tinted bar holds the
 * tabs, and the chosen one is raised, white like the panel below it and marked with a colored top edge, so
 * it can be told from the others by more than the text. All the panels stay mounted and only the chosen one is
 * seen, so what a person was writing in a tab is still there when they come back. Left and right
 * arrows, Home and End move among the tabs.
 */
export function Tabs({ label, tabs, value, onValueChange }: TabsProps) {
  const id = useId()
  const [own, setOwn] = useState(tabs[0]?.id)
  const current = value ?? own
  const setCurrent = (next: string) => {
    setOwn(next)
    onValueChange?.(next)
  }
  const buttons = useRef(new Map<string, HTMLButtonElement>())

  const go = (tab: Tab | undefined) => {
    if (!tab) return
    setCurrent(tab.id)
    buttons.current.get(tab.id)?.focus()
  }

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1
    const target =
      event.key === 'ArrowRight' ? (index + 1) % tabs.length
      : event.key === 'ArrowLeft' ? (index - 1 + tabs.length) % tabs.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null
    if (target === null) return
    event.preventDefault()
    go(tabs[target])
  }

  return (
    <div className="flex min-w-0 flex-col">
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-y border-line bg-canvas px-4 pt-2">
        {tabs.map((tab, index) => {
          const selected = tab.id === current
          return (
            <button
              key={tab.id}
              ref={(element) => {
                if (element) buttons.current.set(tab.id, element)
                else buttons.current.delete(tab.id)
              }}
              id={`${id}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${id}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setCurrent(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`-mb-px min-h-11 shrink-0 rounded-t-control border border-t-2 px-5 whitespace-nowrap ${
                selected
                  ? 'border-line border-t-brand border-b-sheet bg-sheet font-semibold text-brand'
                  : 'border-transparent text-ink hover:bg-sheet/70'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${id}-panel-${tab.id}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${tab.id}`}
          hidden={tab.id !== current}
          className="flex min-w-0 flex-col gap-4 p-6"
        >
          {tab.content}
        </div>
      ))}
    </div>
  )
}
