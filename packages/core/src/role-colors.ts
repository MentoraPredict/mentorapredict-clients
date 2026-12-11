import { isBaseRole, type BaseRole, type InstitutionRole } from './roles'

/** Colour of each role (DOC-UXD-06). The web has the same values in its style sheet. */
export const ROLE_COLORS: Record<BaseRole | 'CUSTOM', { main: string; soft: string }> = {
  ADM: { main: '#103961', soft: '#eaf1ff' },
  AUT: { main: '#4338ca', soft: '#eef2ff' },
  SEC: { main: '#0369a1', soft: '#e0f2fe' },
  INS: { main: '#475569', soft: '#f1f5f9' },
  DOC: { main: '#0b7a7b', soft: '#e6f6f6' },
  EST: { main: '#1d4ed8', soft: '#eff6ff' },
  REP: { main: '#047857', soft: '#ecfdf5' },
  DEC: { main: '#7e22ce', soft: '#faf5ff' },
  FIN: { main: '#a16207', soft: '#fefce8' },
  CTE: { main: '#9a3412', soft: '#fff7ed' },
  CUSTOM: { main: '#3f3f46', soft: '#f4f4f5' },
}

export const roleColorKey = (role: InstitutionRole) => (isBaseRole(role) ? role : 'CUSTOM')

export const roleColors = (role: InstitutionRole) => ROLE_COLORS[roleColorKey(role)]
