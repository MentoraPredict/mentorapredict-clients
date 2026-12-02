import { ChevronDown, LogOut, UserRound } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { roleLabel, type InstitutionRole } from '@/auth/roles'
import { RoleLabel } from '@/components/atoms/RoleLabel'
import { roleStyle } from '@/components/atoms/roleStyle'
import { useDisclosure } from '@/components/molecules/useDisclosure'
import { messages } from '@/i18n/es-EC'

export interface UserMenuProps {
  roles: InstitutionRole[]
  activeRole: InstitutionRole
  onRoleChange(role: InstitutionRole): void
  onSignOut(): void
}

const item = 'flex min-h-11 w-full items-center gap-3 px-4 text-sm hover:bg-canvas'

export function UserMenu({ roles, activeRole, onRoleChange, onSignOut }: UserMenuProps) {
  const { open, setOpen, containerRef, triggerRef } = useDisclosure()
  const panelId = useId()
  const ActiveIcon = roleStyle(activeRole).icon

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${messages.userMenu.open}. ${messages.home.activeRole}: ${roleLabel(activeRole)}`}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 rounded-control px-2 hover:bg-canvas"
      >
        {/* Small screens only have room for the icon; the name is under the institution. */}
        <span className="flex size-8 items-center justify-center rounded-full bg-role-soft text-role sm:hidden">
          <ActiveIcon className="size-5" aria-hidden="true" />
        </span>
        <span className="hidden max-w-72 min-w-0 sm:flex">
          <RoleLabel role={activeRole} truncate />
        </span>
        <ChevronDown className="size-4 text-ink-soft" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-card border border-line bg-sheet py-2 shadow-lg"
        >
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
          <Link to="/perfil" className={item} onClick={() => setOpen(false)}>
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
