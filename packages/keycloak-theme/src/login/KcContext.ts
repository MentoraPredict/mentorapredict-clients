import type { ExtendKcContext } from 'keycloakify/login'

// The realm adds nothing to the context that Keycloakify does not already describe.
export type KcContextExtension = Record<never, never>
export type KcContextExtensionPerPage = Record<never, never>

export type KcContext = ExtendKcContext<KcContextExtension, KcContextExtensionPerPage>
