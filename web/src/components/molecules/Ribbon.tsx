/**
 * A diagonal ribbon on the top right corner of a card, as the "archived" ribbon of Odoo. The card must be
 * `relative overflow-hidden`. It is decoration: the screen must also say it in text (for example, in the status bar).
 */
export function Ribbon({ children }: { children: string }) {
  return (
    <div aria-hidden="true" data-ribbon className="pointer-events-none absolute top-0 right-0 z-10 size-28 overflow-hidden">
      <span className="absolute top-[1.6rem] -right-[2.6rem] w-40 rotate-45 bg-danger py-1 text-center text-xs font-bold tracking-widest text-white uppercase shadow-sm">
        {children}
      </span>
    </div>
  )
}
