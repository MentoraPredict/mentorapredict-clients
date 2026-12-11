// PROVISIONAL: tenant-service does not exist yet. These types follow the proposal of
// docs/proposals/tenant-service.openapi.yaml. When the service publishes its contract, replace them
// with the generated types and delete the proposal.

export type Funding = 'FISCAL' | 'FISCOMISIONAL' | 'MUNICIPAL' | 'PARTICULAR'
export type Regime = 'SIERRA_AMAZONIA' | 'COSTA_GALAPAGOS'
export type Area = 'URBANA' | 'RURAL'

/** What every signed-in person needs from the installation. */
export interface Installation {
  institutionName: string | null
  /** Codes of the modules that are on, such as MOD-05. */
  activeModules: string[]
}

export interface ModuleSetting {
  code: string
  contracted: boolean
  enabled: boolean
  /** It cannot be turned off. */
  mandatory: boolean
  /** Codes of the modules that must be on before this one. */
  requires: string[]
}

export interface ModuleSettingsResponse {
  modules: ModuleSetting[]
}

export interface Institution {
  name: string
  /** Code that the government gives to the institution. The identifier of the system is another. */
  amie: string | null
  funding: Funding | null
  regime: Regime | null
  district: string | null
  area: Area | null
}
