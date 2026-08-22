import type {
  AppState,
  ChangePlacementInput,
  CreateNoteInput,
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

export interface CreateNoteDialogRequest {
  sourceWindowId: string
}

export interface StickyApi {
  getState: () => Promise<AppState>
  createNote: (input: CreateNoteInput) => Promise<AppState>
  updateNote: (noteId: string, patch: UpdateNotePatch) => Promise<AppState>
  deleteNote: (noteId: string) => Promise<AppState>
  changePlacement: (input: ChangePlacementInput) => Promise<AppState>
  setActiveNote: (windowId: string, noteId: string) => Promise<AppState>
  setAlwaysOnTop: (windowId: string, value: boolean) => Promise<AppState>
  hideWindow: (windowId: string) => Promise<void>
  minimizeWindow: (windowId: string) => Promise<void>
  updateSettings: (defaultPlacement: PlacementMode) => Promise<AppState>
  onStateChanged: (listener: (state: AppState) => void) => () => void
  onOpenCreateDialog: (listener: (request: CreateNoteDialogRequest) => void) => () => void
}

export type { AppState, ChangePlacementInput, CreateNoteInput, NoteColor, PlacementMode, UpdateNotePatch, WindowBounds }
