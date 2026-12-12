import type { InstitutionRole } from '@/auth/roles'
import { roleStyle } from './roleStyle'

/*
 * Drawn in a box of 64 units: a triangle of 50, a white gap of 7 and a stripe of 7, measured along
 * the edges. The box measures 64 px, and 46 px on small screens.
 */

/**
 * The corner of the header that makes the active role easy to recognise. It takes the colour of the
 * closest `data-role`. It is decoration: the name of the role is already written next to it.
 */
export function RoleCorner({ role }: { role: InstitutionRole }) {
  const Icon = roleStyle(role).icon
  return (
    <svg
      data-role-corner
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 64 64"
      // Over the top stripe of the header, so the white gap also cuts it.
      className="pointer-events-none absolute -top-1 right-0 size-11.5 sm:size-16"
    >
      <polygon points="0,0 7,0 64,57 64,64" className="fill-role" />
      <polygon points="7,0 14,0 64,50 64,57" className="fill-sheet" />
      <polygon points="14,0 64,0 64,50" className="fill-role" />
      {/* On small screens the icon would be too small to read, and the menu already shows it. */}
      <Icon x={41} y={5} width={18} height={18} className="hidden text-white sm:block" />
    </svg>
  )
}
