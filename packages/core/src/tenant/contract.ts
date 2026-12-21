// Types of the answers and requests of tenant-service. They follow its published contract:
// libs/contracts/openapi/tenant-service.yaml of mentorapredict-services. A field that the service does
// not know yet is absent from the answer, not null.

export type Funding = 'FISCAL' | 'FISCOMISIONAL' | 'MUNICIPAL' | 'PARTICULAR'
export type Regime = 'SIERRA_AMAZONIA' | 'COSTA_GALAPAGOS'
/** When it is not registered, it counts as HISPANA. */
export type EducationModel = 'HISPANA' | 'INTERCULTURAL_BILINGUE'
/** When it is not registered, it counts as ORDINARIA. */
export type OfferType = 'ORDINARIA' | 'EXTRAORDINARIA'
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
  /** The same identifier as the installation. */
  id: string
  name: string
  /** Code that the government gives to the institution. The identifier of the system is another. */
  amie?: string
  funding?: Funding
  regime?: Regime
  educationModel?: EducationModel
  offerType?: OfferType
  district?: string
  area?: Area
  status: 'ACTIVE' | 'SUSPENDED'
  /** When the data were complete and the institution was registered. It does not change after that. */
  registeredAt?: string
  /** The logo of the institution: an https address or a small image as data (see `isPictureSource`). In a correction, empty removes it. */
  logo?: string | null
}

/** Only the fields that change are sent. The AMIE, once written, can be corrected but not removed. */
export type InstitutionCorrection = Partial<Omit<Institution, 'id' | 'status' | 'registeredAt'>>

export type GradingPeriodsType = 'BIMESTRAL' | 'TRIMESTRAL' | 'QUIMESTRAL' | 'OTRO'

/** Value of GRADING_PERIODS, the only parameter for now. */
export interface GradingPeriods {
  /** From 1 to 12. */
  count: number
  type: GradingPeriodsType
}

export type ParameterCode = 'GRADING_PERIODS'

export interface ParameterVersion {
  code: ParameterCode
  value: GradingPeriods
  /** First day in which it rules, as YYYY-MM-DD. */
  validFrom: string
  /** Last day in which it rules. Absent while it is the last version, and in an archived one. */
  validUntil?: string
  createdBy?: string
  createdAt: string
  archivedBy?: string
  /** Only in the history. An archived version neither rules nor is scheduled. */
  archivedAt?: string
  /** Text that supports the change, such as the number of a resolution. */
  supportingDocument?: string
}

export interface Parameter {
  code: ParameterCode
  current?: ParameterVersion
  /** Versions that start after today, the nearest first. */
  scheduled: ParameterVersion[]
}

export interface ParameterList {
  parameters: Parameter[]
}

export interface ParameterHistory {
  code: ParameterCode
  /** From the oldest to the newest, with the archived ones. */
  versions: ParameterVersion[]
}

export interface ParameterChange {
  value: GradingPeriods
  validFrom: string
  supportingDocument?: string
}
