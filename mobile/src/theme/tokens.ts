/** Semantic tokens of DOC-UXD-03 (light theme), the same values as the web. */
export const colors = {
  ink: '#1a1f2b',
  inkSoft: '#475066',
  canvas: '#f3f5f9',
  sheet: '#ffffff',
  line: '#d9dee8',
  control: '#6b7385',
  brand: '#1d4ed8',
  brandSoft: '#eff4ff',
  onBrand: '#ffffff',
  success: '#15803d',
  successSoft: '#e9f7ee',
  warning: '#b45309',
  warningSoft: '#fef3e2',
  danger: '#b91c1c',
  dangerSoft: '#fdecec',
  info: '#0369a1',
  infoSoft: '#e7f4fb',
  logoNavy: '#103961',
  logoTeal: '#02adb0',
} as const

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const
export const radius = { control: 4, card: 8, dialog: 12, full: 999 } as const
export const font = { small: 13, body: 16, subtitle: 19, title: 26 } as const

/** Smallest side of anything that can be touched (DOC-UXD-02, section 6). */
export const TOUCH = 44
