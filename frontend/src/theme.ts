// Catppuccin Mocha (dark) + Latte (light)

export const darkTheme = {
  bgPage:    '#0f0f13',
  bgDeep:    '#0d0d10',
  bgSurface: '#1e1e2e',
  bgHover:   '#161622',

  border:       '#313244',
  borderStrong: '#45475a',
  borderSubtle: '#1e1e2e',

  textPrimary:   '#cdd6f4',
  textSecondary: '#a6adc8',
  textMuted:     '#6c7086',
  textFaint:     '#585b70',

  blue:   '#89b4fa',
  green:  '#a6e3a1',
  red:    '#f38ba8',
  yellow: '#f9e2af',
  purple: '#cba6f7',
  cyan:   '#89dceb',

  monacoTheme: 'vs-dark' as const,
} as const

export const lightTheme = {
  bgPage:    '#eff1f5',
  bgDeep:    '#e6e9ef',
  bgSurface: '#ffffff',
  bgHover:   '#dce0e8',

  border:       '#ccd0da',
  borderStrong: '#bcc0cc',
  borderSubtle: '#e6e9ef',

  textPrimary:   '#4c4f69',
  textSecondary: '#5c5f77',
  textMuted:     '#8c8fa1',
  textFaint:     '#9ca0b0',

  blue:   '#1e66f5',
  green:  '#40a02b',
  red:    '#d20f39',
  yellow: '#df8e1d',
  purple: '#8839ef',
  cyan:   '#04a5e5',

  monacoTheme: 'vs' as const,
} as const

export const themes = { dark: darkTheme, light: lightTheme }
export type Theme = keyof typeof themes
export type Colors = typeof darkTheme
