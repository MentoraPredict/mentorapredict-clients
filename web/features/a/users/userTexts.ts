import { ACCESS_KIND_TEXTS } from '@mentorapredict/core/identity/userViews'
import { INSTITUTION_ROLES, isBaseRole } from '@/auth/roles'

/** How the access methods are called. The model of the user has the same texts in its field `method`. */
export const METHODS: Record<string, string> = ACCESS_KIND_TEXTS

/** The token carries no name for a custom role. */
export const roleName = (code: string) => (isBaseRole(code) ? INSTITUTION_ROLES[code] : 'Rol personalizado')
