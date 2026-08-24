import type {
  AppState,
  ChangePlacementInput,
  CreateNoteInput,
  Locale,
  NoteColor,
  PlacementMode,
  UpdateNotePatch,
  WindowBounds
} from './types'

export interface WindowSummary {
  id: string
  title: string
  noteCount: number
}

export interface StickyApi {
  getState: () => Promise<AppState>
  getStateNow: () => AppState
  createNote: (input: CreateNoteInput) => Promise<AppState>
  updateNote: (noteId: string, patch: UpdateNotePatch) => Promise<AppState>
  updateNoteNow: (noteId: string, patch: UpdateNotePatch) => AppState
  deleteNote: (noteId: string) => Promise<AppState>
  changePlacement: (input: ChangePlacementInput) => Promise<AppState>
  setActiveNote: (windowId: string, noteId: string) => Promise<AppState>
  reorderNotes: (windowId: string, noteId: string, insertIndex: number) => Promise<AppState>
  setAlwaysOnTop: (windowId: string, value: boolean) => Promise<AppState>
  hideWindow: (windowId: string) => Promise<void>
  minimizeWindow: (windowId: string) => Promise<void>
  minimizeSelf: () => Promise<void>
  openAbout: () => Promise<void>
  closeAbout: () => Promise<void>
  openExternal: (url: string) => Promise<void>
  openHttp: (url: string) => Promise<void>
  getAppInfo: () => Promise<{ name: string; version: string }>
  dragStart: () => void
  dragMove: () => void
  dragEnd: () => void
  showContextMenu: () => void
  updateSettings: (defaultPlacement: PlacementMode) => Promise<AppState>
  updateLocale: (locale: Locale) => Promise<AppState>
  onStateChanged: (listener: (state: AppState) => void) => () => void
  onFlushRequest: (listener: () => void) => () => void
}

export type { AppState, ChangePlacementInput, CreateNoteInput, Locale, NoteColor, PlacementMode, UpdateNotePatch, WindowBounds }
