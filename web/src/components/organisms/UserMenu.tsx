import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { roleLabel, type InstitutionRole } from '@/auth/roles'
import { RoleLabel } from '@/components/atoms/RoleLabel'
import { roleStyle } from '@/components/atoms/roleStyle'
import { UserAvatar, type Person } from '@/components/atoms/UserAvatar'
import { useDisclosure } from '@/components/molecules/useDisclosure'
import { messages } from '@/i18n/es-EC'

export interface UserMenuProps {
  person: Person
  roles: InstitutionRole[]
  activeRole: InstitutionRole
  onRoleChange(role: InstitutionRole): void
  onSignOut(): void
  /** Only for who may use debug mode: the switch in the menu. */
  debug?: { enabled: boolean; onChange(enabled: boolean): void }
  /** Where "Mi perfil" goes: the sheet of the person in the users application when the role has it, `/profile` otherwise. */
  profileHref?: string
}

const item = 'flex min-h-11 w-full items-center gap-3 px-4 text-sm hover:bg-canvas'

export function UserMenu({ person, roles, activeRole, onRoleChange, onSignOut, debug, profileHref = '/profile' }: UserMenuProps) {
  const { open, setOpen, containerRef, triggerRef } = useDisclosure()
  const panelId = useId()

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${messages.userMenu.open}. ${messages.home.activeRole}: ${roleLabel(activeRole)}`}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 rounded-control px-1 hover:bg-canvas sm:px-2"
      >
        {/* Small screens only have room for the photo; the role is under the institution. */}
        <span className="hidden max-w-64 min-w-0 flex-col items-end sm:flex">
          {person.name && <span className="max-w-full truncate text-sm leading-tight font-bold">{person.name}</span>}
          <span className="max-w-full truncate text-xs font-semibold text-role">{roleLabel(activeRole)}</span>
        </span>
        <UserAvatar role={activeRole} person={person} />
        <ChevronDown className="hidden size-4 text-ink-soft sm:block" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 z-40 mt-2 max-h-[calc(100dvh-6rem)] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-card border border-line bg-sheet pb-2 shadow-lg"
        >
          <div data-role={roleStyle(activeRole).key} className="mb-2 flex items-center gap-3 bg-role-soft px-4 py-3">
            <UserAvatar role={activeRole} person={person} large />
            <div className="min-w-0">
              {person.name && <p className="truncate font-bold">{person.name}</p>}
              <p className="text-xs font-semibold text-role">{roleLabel(activeRole)}</p>
            </div>
          </div>
          {roles.length > 1 && (
            <fieldset className="min-w-0 border-b border-line pb-2">
              <legend className="px-4 py-1 text-xs font-bold text-ink-soft">
                {messages.userMenu.changeRole}
              </legend>
              {roles.map((role) => (
                <label
                  key={role}
                  className={`${item} cursor-pointer ${role === activeRole ? 'bg-brand-soft font-semibold text-brand' : ''}`}
                >
                  <input
                    type="radio"
                    name={`${panelId}-role`}
                    checked={role === activeRole}
                    onChange={() => onRoleChange(role)}
                    className="size-4 accent-brand"
                  />
                  <RoleLabel role={role} />
                </label>
              ))}
            </fieldset>
          )}
          {debug && (
            <div className="border-b border-line pb-2">
              <p className="px-4 py-1 text-xs font-bold text-ink-soft">{messages.userMenu.debug}</p>
              <label className={`${item} cursor-pointer`}>
                <input
                  type="checkbox"
                  role="switch"
                  checked={debug.enabled}
                  onChange={(event) => debug.onChange(event.target.checked)}
                  className="size-4 accent-brand"
                />
                {messages.userMenu.debugSwitch}
              </label>
            </div>
          )}
          <Link to={profileHref} className={item} onClick={() => setOpen(false)}>
            <UserRound className="size-4" aria-hidden="true" />
            {messages.userMenu.profile}
          </Link>
          <button type="button" className={item} onClick={onSignOut}>
            <LogOut className="size-4" aria-hidden="true" />
            {messages.userMenu.signOut}
          </button>
        </div>
      )}
    </div>
  )
}
