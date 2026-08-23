import type { NoteColor } from './types'
import { t, type Locale } from './i18n'

const COLOR_KEYS = {
  yellow: 'colorYellow',
  pink: 'colorPink',
  blue: 'colorBlue',
  green: 'colorGreen',
  purple: 'colorPurple',
  orange: 'colorOrange'
} as const

export function colorLabel(locale: Locale, color: NoteColor): string {
  return t(locale, COLOR_KEYS[color])
}

export { untitledLabel } from './i18n'
