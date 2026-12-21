import type { ApiClient } from './api'

/**
 * History of one record: what changed and the notes that people wrote (MPC-676). Every view uses
 * this format, and each service keeps the history of its own records.
 */
export interface HistoryEntry {
  id: string
  /** Date and time in ISO 8601. */
  at: string
  authorId: string
  /** Absent when the author has no local user name. */
  authorName?: string
  /** An entry has an action (a change) or a note. */
  action?: string
  /** A secret comes without values. */
  changes: HistoryChange[]
  note?: string
}

export interface HistoryChange {
  field: string
  before?: string
  after?: string
}

export const MAX_NOTE = 2000
/** The server answers only the most recent entries. */
export const MAX_ENTRIES = 100

/** `path` is the history of one record, such as `/v1/access-providers/{id}/history`. */
export const readHistory = (api: ApiClient, path: string) => api.send<{ entries: HistoryEntry[] }>('GET', path)

export const addNote = (api: ApiClient, path: string, note: string) => api.send<void>('POST', path, { note })

const ACTIONS: Record<string, string> = {
  MODULE_UPDATED: 'Cambió el módulo',
  INSTITUTION_UPDATED: 'Cambió los datos de la institución',
  PROVIDER_CREATED: 'Creó el método de acceso',
  PROVIDER_UPDATED: 'Cambió el método de acceso',
  KEYCLOAK_SAVED: 'Guardó la configuración de Keycloak',
  KEYCLOAK_RESTORED: 'Volvió a la configuración original',
  KEYCLOAK_ACCOUNT_LINKED: 'Enlazó una cuenta de Keycloak',
  KEYCLOAK_ACCOUNT_UNLINKED: 'Quitó el enlace con Keycloak',
  USER_PROFILE_CHANGED: 'Cambió los datos de la persona',
}

const FIELDS: Record<string, string> = {
  name: 'Nombre',
  amie: 'Código AMIE',
  funding: 'Sostenimiento',
  regime: 'Régimen',
  district: 'Distrito',
  area: 'Zona',
  logo: 'Logo',
  educationModel: 'Modelo educativo',
  offerType: 'Tipo de oferta',
  firstName: 'Primer nombre',
  secondName: 'Segundo nombre',
  surname: 'Apellido',
  picture: 'Foto',
  enabled: 'Estado',
  position: 'Posición',
  baseUrl: 'Dirección interna',
  publicUrl: 'Dirección pública',
  realm: 'Realm',
  clientId: 'Identificador del cliente',
  secret: 'Secreto',
  keycloakAccount: 'Cuenta de Keycloak',
  username: 'Usuario',
}

// An action or a field that this version does not know is shown as the server sends it.
export const actionText = (action: string) => ACTIONS[action] ?? action
export const fieldText = (field: string) => FIELDS[field] ?? field

const UNSHOWN = new Set(['secret', 'logo', 'picture'])

/** A secret, an image, or a change without values, only says that it changed. */
export const hasValues = ({ field, before, after }: HistoryChange) => !UNSHOWN.has(field) && !!(before || after)
