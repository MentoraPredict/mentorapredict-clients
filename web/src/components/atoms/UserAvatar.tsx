import { UserRound } from 'lucide-react'
import { useState } from 'react'
import type { InstitutionRole } from '@/auth/roles'
import { roleStyle } from './roleStyle'

/** What is known of who is signed in. Both can be missing. */
export interface Person {
  name?: string
  picture?: string
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()

/**
 * The photo of the person inside a ring of the colour of the active role, with its icon. It is
 * decoration: the name of the role is written next to it or in the label of its button.
 */
export function UserAvatar({ role, person, large = false }: { role: InstitutionRole; person: Person; large?: boolean }) {
  const { key, icon: RoleIcon } = roleStyle(role)
  const [broken, setBroken] = useState<string>()
  const photo = person.picture !== broken ? person.picture : undefined

  return (
    <span data-role={key} data-avatar aria-hidden="true" className={`relative flex shrink-0 ${large ? 'size-14' : 'size-10'}`}>
      <span className="flex size-full overflow-hidden rounded-full border-2 border-role bg-sheet p-0.5">
        {photo ? (
          <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(photo)} className="size-full rounded-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center rounded-full bg-role-soft text-sm font-bold text-role">
            {person.name ? initials(person.name) : <UserRound className="size-5" />}
          </span>
        )}
      </span>
      <span className="absolute -right-1 -bottom-0.5 flex size-5 items-center justify-center rounded-full border-2 border-sheet bg-role text-white">
        <RoleIcon className="size-2.5" />
      </span>
    </span>
  )
}
