import type { Failure } from '@/api/client'

/**
 * identity-service does not list the users yet: it only finds one local account by its user name, and
 * rejects the request without it. These failures mean that, not that something went wrong.
 */
export const listingUnavailable = (failure: Failure) => failure === 'invalid' || failure === 'not-found'
