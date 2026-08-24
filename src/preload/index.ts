import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppState,
  ChangePlacementInput,
  CreateNoteInput,
  Locale,
  PlacementMode,
  StickyApi,
  UpdateNotePatch
} from '../shared/ipc'

const api: StickyApi = {
  getState: () => ipcRenderer.invoke('state:get'),
  getStateNow: () => ipcRenderer.sendSync('state:get-sync') as AppState,
  createNote: (input: CreateNoteInput) => ipcRenderer.invoke('notes:create', input),
  updateNote: (noteId: string, patch: UpdateNotePatch) =>
    ipcRenderer.invoke('notes:update', noteId, patch),
  updateNoteNow: (noteId: string, patch: UpdateNotePatch) =>
    ipcRenderer.sendSync('notes:update-sync', noteId, patch) as AppState,
  deleteNote: (noteId: string) => ipcRenderer.invoke('notes:delete', noteId),
  changePlacement: (input: ChangePlacementInput) =>
    ipcRenderer.invoke('notes:change-placement', input),
  setActiveNote: (windowId: string, noteId: string) =>
    ipcRenderer.invoke('windows:set-active', windowId, noteId),
  reorderNotes: (windowId: string, noteId: string, insertIndex: number) =>
    ipcRenderer.invoke('windows:reorder-notes', windowId, noteId, insertIndex),
  setAlwaysOnTop: (windowId: string, value: boolean) =>
    ipcRenderer.invoke('windows:set-always-on-top', windowId, value),
  hideWindow: (windowId: string) => ipcRenderer.invoke('windows:hide', windowId),
  minimizeWindow: (windowId: string) => ipcRenderer.invoke('windows:minimize', windowId),
  minimizeSelf: () => ipcRenderer.invoke('windows:minimize-self'),
  openAbout: () => ipcRenderer.invoke('about:open'),
  closeAbout: () => ipcRenderer.invoke('about:close'),
  openExternal: (url: string) => ipcRenderer.invoke('shell:open-external', url),
  openHttp: (url: string) => ipcRenderer.invoke('shell:open-http', url),
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  dragStart: () => {
    ipcRenderer.send('windows:drag-start')
  },
  dragMove: () => {
    ipcRenderer.send('windows:drag-move')
  },
  dragEnd: () => {
    ipcRenderer.send('windows:drag-end')
  },
  showContextMenu: () => {
    ipcRenderer.send('menu:context')
  },
  updateSettings: (defaultPlacement: PlacementMode) =>
    ipcRenderer.invoke('settings:update-placement', defaultPlacement),
  updateLocale: (locale: Locale) => ipcRenderer.invoke('settings:update-locale', locale),
  onStateChanged: (listener) => {
    const handler = (_event: unknown, next: AppState): void => {
      listener(next)
    }
    ipcRenderer.on('state:changed', handler)
    return () => {
      ipcRenderer.removeListener('state:changed', handler)
    }
  },
  onFlushRequest: (listener) => {
    const handler = (): void => {
      listener()
    }
    ipcRenderer.on('ui:flush', handler)
    return () => {
      ipcRenderer.removeListener('ui:flush', handler)
    }
  }
}

contextBridge.exposeInMainWorld('sticky', api)
