/**
 * The title of a screen for people who use a screen reader. The visible one is the last level of the
 * breadcrumbs, so the screen does not repeat it.
 */
export function HiddenTitle({ children }: { children: string }) {
  return <h1 className="sr-only">{children}</h1>
}
