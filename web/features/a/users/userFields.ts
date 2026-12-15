import type { UserItem } from '@mentorapredict/core/identity/api'
import { splitName } from '@mentorapredict/core/identity/names'
import type { InstitutionRole } from '@/auth/roles'

/** The data of a person that an administrator may change. The user name, the access method and the e-mail are not here. */
export const PROFILE_FIELDS = ['firstName', 'secondName', 'surname', 'picture'] as const
export type UserField = (typeof PROFILE_FIELDS)[number]

/**
 * Which fields of a user the active role may change. Today only the administrator reaches the screen. When
 * identity-service evaluates permissions (MPC-718), this answer comes from the server and the screen
 * asks for it instead of deciding by the role. The e-mail has its own flow, with verification.
 */
export const editableFields = (role: InstitutionRole): ReadonlySet<UserField> =>
  role === 'ADM' ? new Set<UserField>(PROFILE_FIELDS) : new Set<UserField>()

/** The editable data of a user as the form shows it, with every part as text. */
export type Profile = Record<UserField, string>

/** Uses the parts that the service sent, and splits `name` when it did not. */
export function profileOf(user: UserItem): Profile {
  const split = splitName(user.name)
  return {
    firstName: user.firstName ?? split.firstName,
    secondName: user.secondName ?? '',
    surname: user.surname ?? split.surname,
    picture: user.picture ?? '',
  }
}
