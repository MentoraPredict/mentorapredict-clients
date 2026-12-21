import { useState } from 'react'

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()

/**
 * The photo of a person, or their initials in a circle when there is none or it does not load. It is
 * decoration: the name is always written next to it.
 */
export function InitialsAvatar({ name, picture }: { name: string; picture?: string | undefined }) {
  const [broken, setBroken] = useState<string>()
  const photo = picture && picture !== broken ? picture : undefined
  return (
    <span
      aria-hidden="true"
      className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-xl font-bold text-brand ring-4 ring-sheet"
    >
      {photo ? (
        <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(photo)} className="size-full object-cover" />
      ) : (
        initials(name) || '?'
      )}
    </span>
  )
}
