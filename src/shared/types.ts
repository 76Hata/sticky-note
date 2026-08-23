export const NOTE_COLORS = ['yellow', 'pink', 'blue', 'green', 'purple', 'orange'] as const
export type NoteColor = (typeof NOTE_COLORS)[number]

export type PlacementMode = 'new-window' | 'existing-tab'
export type { Locale } from './i18n'

export interface Note {
  id: string
  title: string
  content: string
  color: NoteColor
  createdAt: number
  updatedAt: number
}

export interface WindowBounds {
  x: number
  y: number
  width: number
  height: number
}

export interface NoteWindowState {
  id: string
  noteIds: string[]
  activeNoteId: string
  bounds: WindowBounds
  alwaysOnTop: boolean
  visible: boolean
}

export interface Settings {
  defaultPlacement: PlacementMode
  locale: import('./i18n').Locale
}

export interface AppState {
  notes: Note[]
  windows: NoteWindowState[]
  settings: Settings
}

export interface CreateNoteInput {
  title: string
  content: string
  color: NoteColor
  placement: PlacementMode
  targetWindowId?: string
}

export interface UpdateNotePatch {
  title?: string
  content?: string
  color?: NoteColor
}

export type ChangePlacementInput =
  | { noteId: string; mode: 'new-window' }
  | { noteId: string; mode: 'existing-tab'; targetWindowId: string }

export const DEFAULT_BOUNDS: WindowBounds = {
  x: 96,
  y: 96,
  width: 360,
  height: 440
}

export const MIN_WINDOW_SIZE = {
  width: 280,
  height: 240
}

export const COLOR_HEX: Record<NoteColor, string> = {
  yellow: '#fff3a0',
  pink: '#ffd0e0',
  blue: '#cfe4ff',
  green: '#d4f0c2',
  purple: '#e6d6ff',
  orange: '#ffd7b0'
}

export function createEmptyState(): AppState {
  return {
    notes: [],
    windows: [],
    settings: {
      defaultPlacement: 'new-window',
      locale: 'ja'
    }
  }
}
