import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppState,
  ChangePlacementInput,
  CreateNoteDialogRequest,
  CreateNoteInput,
  PlacementMode,
  StickyApi,
  UpdateNotePatch
} from '../shared/ipc'

const api: StickyApi = {
  getState: () => ipcRenderer.invoke('state:get'),
  createNote: (input: CreateNoteInput) => ipcRenderer.invoke('notes:create', input),
  updateNote: (noteId: string, patch: UpdateNotePatch) =>
    ipcRenderer.invoke('notes:update', noteId, patch),
  deleteNote: (noteId: string) => ipcRenderer.invoke('notes:delete', noteId),
  changePlacement: (input: ChangePlacementInput) =>
    ipcRenderer.invoke('notes:change-placement', input),
  setActiveNote: (windowId: string, noteId: string) =>
    ipcRenderer.invoke('windows:set-active', windowId, noteId),
  setAlwaysOnTop: (windowId: string, value: boolean) =>
    ipcRenderer.invoke('windows:set-always-on-top', windowId, value),
  hideWindow: (windowId: string) => ipcRenderer.invoke('windows:hide', windowId),
  minimizeWindow: (windowId: string) => ipcRenderer.invoke('windows:minimize', windowId),
  updateSettings: (defaultPlacement: PlacementMode) =>
    ipcRenderer.invoke('settings:update-placement', defaultPlacement),
  onStateChanged: (listener) => {
    const handler = (_event: unknown, next: AppState): void => {
      listener(next)
    }
    ipcRenderer.on('state:changed', handler)
    return () => {
      ipcRenderer.removeListener('state:changed', handler)
    }
  },
  onOpenCreateDialog: (listener) => {
    const handler = (_event: unknown, request: CreateNoteDialogRequest): void => {
      listener(request)
    }
    ipcRenderer.on('ui:open-create-dialog', handler)
    return () => {
      ipcRenderer.removeListener('ui:open-create-dialog', handler)
    }
  }
}

contextBridge.exposeInMainWorld('sticky', api)
