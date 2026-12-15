import { School } from 'lucide-react'
import { useState } from 'react'

/** The logo of the institution, whole and not cropped, or a school mark when there is none or it does not load. */
export function LogoMark({ logo }: { logo?: string | undefined }) {
  const [broken, setBroken] = useState<string>()
  const shown = logo && logo !== broken ? logo : undefined
  return (
    <span aria-hidden="true" className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-card border border-line bg-canvas p-2 text-ink-soft">
      {shown ? (
        <img src={shown} alt="" referrerPolicy="no-referrer" onError={() => setBroken(shown)} className="size-full object-contain" />
      ) : (
        <School className="size-10" />
      )}
    </span>
  )
}
