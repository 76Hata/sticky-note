import { moveNoteId } from './tabReorder'
import {
  DEFAULT_BOUNDS,
  type AppState,
  type ChangePlacementInput,
  type CreateNoteInput,
  type Note,
  type NoteWindowState,
  type UpdateNotePatch,
  type WindowBounds
} from './types'

export class LayoutError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'LayoutError'
    this.code = code
  }
}

export function nextCascadeBounds(windows: readonly NoteWindowState[]): WindowBounds {
  const visibleCount = windows.filter((window) => window.visible).length
  const offset = (visibleCount % 8) * 28
  return {
    x: DEFAULT_BOUNDS.x + offset,
    y: DEFAULT_BOUNDS.y + offset,
    width: DEFAULT_BOUNDS.width,
    height: DEFAULT_BOUNDS.height
  }
}

export function findWindowByNoteId(
  state: AppState,
  noteId: string
): NoteWindowState | undefined {
  return state.windows.find((window) => window.noteIds.includes(noteId))
}

export function getOrphanNoteIds(state: AppState): string[] {
  const placed = new Set(state.windows.flatMap((window) => window.noteIds))
  return state.notes.filter((note) => !placed.has(note.id)).map((note) => note.id)
}

export function listAttachTargets(state: AppState, noteId: string): NoteWindowState[] {
  return state.windows.filter(
    (window) => window.visible && !window.noteIds.includes(noteId)
  )
}

function requireNote(state: AppState, noteId: string): Note {
  const note = state.notes.find((item) => item.id === noteId)
  if (!note) {
    throw new LayoutError('NOTE_NOT_FOUND', `Note not found: ${noteId}`)
  }
  return note
}

function requireWindow(state: AppState, windowId: string): NoteWindowState {
  const window = state.windows.find((item) => item.id === windowId)
  if (!window) {
    throw new LayoutError('WINDOW_NOT_FOUND', `Window not found: ${windowId}`)
  }
  return window
}

function removeNoteFromWindows(windows: NoteWindowState[], noteId: string): NoteWindowState[] {
  return windows.flatMap((window) => {
    if (!window.noteIds.includes(noteId)) {
      return [window]
    }
    const noteIds = window.noteIds.filter((id) => id !== noteId)
    if (noteIds.length === 0) {
      return []
    }
    const activeNoteId =
      window.activeNoteId === noteId ? (noteIds[noteIds.length - 1] ?? noteIds[0]) : window.activeNoteId
    if (!activeNoteId) {
      return []
    }
    return [{ ...window, noteIds, activeNoteId }]
  })
}

export function createNote(
  state: AppState,
  input: CreateNoteInput,
  ids: { noteId: string; windowId: string },
  now: number
): AppState {
  const note: Note = {
    id: ids.noteId,
    title: input.title,
    content: input.content,
    color: input.color,
    createdAt: now,
    updatedAt: now
  }

  if (input.placement === 'existing-tab') {
    const targetWindowId = input.targetWindowId
    if (!targetWindowId) {
      throw new LayoutError('TARGET_WINDOW_REQUIRED', 'Tab placement needs a target window')
    }
    const target = requireWindow(state, targetWindowId)
    return {
      notes: [...state.notes, note],
      windows: state.windows.map((window) =>
        window.id === target.id
          ? {
              ...window,
              noteIds: [...window.noteIds, note.id],
              activeNoteId: note.id,
              visible: true
            }
          : window
      ),
      settings: { ...state.settings, defaultPlacement: 'existing-tab' }
    }
  }

  const newWindow: NoteWindowState = {
    id: ids.windowId,
    noteIds: [note.id],
    activeNoteId: note.id,
    bounds: nextCascadeBounds(state.windows),
    alwaysOnTop: true,
    visible: true
  }

  return {
    notes: [...state.notes, note],
    windows: [...state.windows, newWindow],
    settings: { ...state.settings, defaultPlacement: 'new-window' }
  }
}

export function updateNote(state: AppState, noteId: string, patch: UpdateNotePatch, now: number): AppState {
  requireNote(state, noteId)
  return {
    ...state,
    notes: state.notes.map((note) => {
      if (note.id !== noteId) {
        return note
      }
      return {
        ...note,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.content !== undefined ? { content: patch.content } : {}),
        ...(patch.color !== undefined ? { color: patch.color } : {}),
        updatedAt: now
      }
    })
  }
}

export function deleteNote(state: AppState, noteId: string): AppState {
  requireNote(state, noteId)
  return {
    ...state,
    notes: state.notes.filter((note) => note.id !== noteId),
    windows: removeNoteFromWindows(state.windows, noteId)
  }
}

export function changePlacement(
  state: AppState,
  input: ChangePlacementInput,
  newWindowId: string
): AppState {
  requireNote(state, input.noteId)
  const current = findWindowByNoteId(state, input.noteId)

  if (input.mode === 'new-window') {
    if (current && current.noteIds.length === 1 && current.noteIds[0] === input.noteId) {
      return {
        ...state,
        windows: state.windows.map((window) =>
          window.id === current.id ? { ...window, visible: true } : window
        )
      }
    }

    const sourceBounds = current?.bounds ?? nextCascadeBounds(state.windows)
    const detached: NoteWindowState = {
      id: newWindowId,
      noteIds: [input.noteId],
      activeNoteId: input.noteId,
      bounds: {
        ...sourceBounds,
        x: sourceBounds.x + 32,
        y: sourceBounds.y + 32
      },
      alwaysOnTop: current?.alwaysOnTop ?? true,
      visible: true
    }

    const windows = current
      ? removeNoteFromWindows(state.windows, input.noteId)
      : state.windows

    return {
      ...state,
      windows: [...windows, detached]
    }
  }

  const target = requireWindow(state, input.targetWindowId)
  if (current?.id === target.id) {
    return state
  }

  const withoutNote = current
    ? removeNoteFromWindows(state.windows, input.noteId)
    : state.windows

  return {
    ...state,
    windows: withoutNote.map((window) =>
      window.id === target.id
        ? {
            ...window,
            noteIds: [...window.noteIds, input.noteId],
            activeNoteId: input.noteId,
            visible: true
          }
        : window
    )
  }
}

export function reorderWindowNotes(
  state: AppState,
  windowId: string,
  noteId: string,
  insertIndex: number
): AppState {
  const window = requireWindow(state, windowId)
  if (!window.noteIds.includes(noteId)) {
    throw new LayoutError('NOTE_NOT_IN_WINDOW', 'Note is not in the target window')
  }
  if (!Number.isInteger(insertIndex)) {
    throw new LayoutError('INVALID_INSERT_INDEX', 'Tab insert index must be an integer')
  }
  const noteIds = moveNoteId(window.noteIds, noteId, insertIndex)
  if (noteIds.every((id, index) => id === window.noteIds[index])) {
    return state
  }
  return {
    ...state,
    windows: state.windows.map((item) => (item.id === windowId ? { ...item, noteIds } : item))
  }
}

export function setActiveNote(state: AppState, windowId: string, noteId: string): AppState {
  const window = requireWindow(state, windowId)
  if (!window.noteIds.includes(noteId)) {
    throw new LayoutError('NOTE_NOT_IN_WINDOW', 'Note is not in the target window')
  }
  return {
    ...state,
    windows: state.windows.map((item) =>
      item.id === windowId ? { ...item, activeNoteId: noteId } : item
    )
  }
}

export function setWindowBounds(state: AppState, windowId: string, bounds: WindowBounds): AppState {
  requireWindow(state, windowId)
  return {
    ...state,
    windows: state.windows.map((window) =>
      window.id === windowId ? { ...window, bounds } : window
    )
  }
}

export function setAlwaysOnTop(state: AppState, windowId: string, alwaysOnTop: boolean): AppState {
  requireWindow(state, windowId)
  return {
    ...state,
    windows: state.windows.map((window) =>
      window.id === windowId ? { ...window, alwaysOnTop } : window
    )
  }
}

export function hideWindow(state: AppState, windowId: string): AppState {
  requireWindow(state, windowId)
  return {
    ...state,
    windows: state.windows.map((window) =>
      window.id === windowId ? { ...window, visible: false } : window
    )
  }
}

export function showWindow(state: AppState, windowId: string): AppState {
  requireWindow(state, windowId)
  return {
    ...state,
    windows: state.windows.map((window) =>
      window.id === windowId ? { ...window, visible: true } : window
    )
  }
}

export function reopenOrphanNote(
  state: AppState,
  noteId: string,
  windowId: string
): AppState {
  requireNote(state, noteId)
  if (findWindowByNoteId(state, noteId)) {
    throw new LayoutError('NOTE_ALREADY_PLACED', 'Note already belongs to a window')
  }
  const newWindow: NoteWindowState = {
    id: windowId,
    noteIds: [noteId],
    activeNoteId: noteId,
    bounds: nextCascadeBounds(state.windows),
    alwaysOnTop: true,
    visible: true
  }
  return {
    ...state,
    windows: [...state.windows, newWindow]
  }
}

export function revealWindows(state: AppState): AppState {
  if (state.windows.length === 0 || state.windows.every((window) => window.visible)) {
    return state
  }
  return {
    ...state,
    windows: state.windows.map((window) => ({ ...window, visible: true }))
  }
}

export function overlayNotePatch(state: AppState, noteId: string, patch: UpdateNotePatch): AppState {
  return {
    ...state,
    notes: state.notes.map((note) => {
      if (note.id !== noteId) {
        return note
      }
      return {
        ...note,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.content !== undefined ? { content: patch.content } : {}),
        ...(patch.color !== undefined ? { color: patch.color } : {})
      }
    })
  }
}

