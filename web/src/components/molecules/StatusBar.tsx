export interface Step {
  id: string
  label: string
}

/**
 * The stages that a record goes through, with the current one marked, as the status bar of Odoo. It
 * only shows the state: a screen that lets the person change it must offer its own button.
 */
export function StatusBar({ label, steps, current }: { label: string; steps: readonly Step[]; current: string }) {
  return (
    <ol aria-label={label} className="flex overflow-hidden rounded-full border border-line bg-sheet text-sm">
      {steps.map((step) => {
        const active = step.id === current
        return (
          <li
            key={step.id}
            aria-current={active ? 'step' : undefined}
            className={`flex min-h-9 items-center px-4 not-first:border-l not-first:border-line ${
              active ? 'bg-brand font-semibold text-on-brand' : 'text-ink-soft'
            }`}
          >
            {step.label}
          </li>
        )
      })}
    </ol>
  )
}
