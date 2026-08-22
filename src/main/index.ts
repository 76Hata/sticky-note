import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BrowserWindow, Menu, Tray, app, ipcMain, nativeImage } from 'electron'
import {
  changePlacement,
  createNote,
  createWelcomeContent,
  deleteNote,
  getOrphanNoteIds,
  hideWindow,
  reopenOrphanNote,
  setActiveNote,
  setAlwaysOnTop,
  setWindowBounds,
  updateNote
} from '../shared/layout'
import type { ChangePlacementInput, CreateNoteInput, PlacementMode, UpdateNotePatch } from '../shared/types'
import { createEmptyState, type AppState, type WindowBounds } from '../shared/types'
import { loadState, saveState } from './store'
import {
  broadcastState,
  createOrUpdateWindows,
  disposeAllWindows,
  findWindowIdByContents,
  focusWindow,
  getBrowserWindow
} from './windows'

let state: AppState = createEmptyState()
let tray: Tray | undefined
let quitting = false

function newId(): string {
  return crypto.randomUUID()
}

async function persist(): Promise<void> {
  await saveState(state)
}

function syncWindows(): void {
  createOrUpdateWindows(state, {
    onBoundsChanged: (windowId, bounds) => {
      state = setWindowBounds(state, windowId, bounds)
      void persist()
    },
    onClosed: (windowId) => {
      if (quitting) {
        return
      }
      state = hideWindow(state, windowId)
      void persist()
      syncWindows()
      broadcastState(state)
      rebuildTray()
    }
  })
}

function applyState(next: AppState): AppState {
  state = next
  void persist()
  syncWindows()
  broadcastState(state)
  rebuildTray()
  return state
}

function seedWelcomeIfNeeded(current: AppState): AppState {
  if (current.notes.length > 0) {
    return current
  }
  return createNote(
    current,
    {
      title: 'はじめに',
      content: createWelcomeContent(),
      color: 'yellow',
      placement: 'new-window'
    },
    { noteId: newId(), windowId: newId() },
    Date.now()
  )
}

function windowTitle(windowId: string): string {
  const windowState = state.windows.find((item) => item.id === windowId)
  const active = state.notes.find((note) => note.id === windowState?.activeNoteId)
  return active?.title.trim() || '無題'
}

function iconImage(): Electron.NativeImage {
  const candidates = [
    join(process.resourcesPath, 'icon.png'),
    join(__dirname, '../../resources/icon.png')
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return nativeImage.createFromPath(candidate)
    }
  }
  return nativeImage.createEmpty()
}

function rebuildTray(): void {
  if (!tray) {
    return
  }
  const visibleWindows = state.windows.filter((window) => window.visible)
  const hiddenWindows = state.windows.filter((window) => !window.visible)
  const orphans = getOrphanNoteIds(state)

  const windowItems = visibleWindows.map((window) => ({
    label: windowTitle(window.id),
    click: () => {
      focusWindow(window.id)
    }
  }))

  const hiddenItems = hiddenWindows.map((window) => ({
    label: windowTitle(window.id),
    click: () => {
      const target = state.windows.find((item) => item.id === window.id)
      if (!target) {
        return
      }
      applyState({
        ...state,
        windows: state.windows.map((item) =>
          item.id === window.id ? { ...item, visible: true } : item
        )
      })
      focusWindow(window.id)
    }
  }))

  const orphanItems = orphans.map((noteId) => {
    const note = state.notes.find((item) => item.id === noteId)
    return {
      label: note?.title.trim() || '無題',
      click: () => {
        applyState(reopenOrphanNote(state, noteId, newId()))
      }
    }
  })

  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '新しい付箋',
        click: () => {
          void openCreateDialog()
        }
      },
      { type: 'separator' },
      ...(windowItems.length > 0
        ? [{ label: '表示中', enabled: false }, ...windowItems]
        : []),
      ...(hiddenItems.length > 0
        ? [{ label: '非表示', enabled: false }, ...hiddenItems]
        : []),
      ...(orphanItems.length > 0
        ? [{ label: '未配置', enabled: false }, ...orphanItems]
        : []),
      { type: 'separator' },
      {
        label: '終了',
        click: () => {
          quitting = true
          disposeAllWindows()
          app.quit()
        }
      }
    ])
  )
}

async function openCreateDialog(): Promise<void> {
  const focused = BrowserWindow.getFocusedWindow()
  const focusedId = focused ? findWindowIdByContents(focused.webContents) : undefined
  if (focusedId) {
    getBrowserWindow(focusedId)?.webContents.send('ui:open-create-dialog', {
      sourceWindowId: focusedId
    })
    focusWindow(focusedId)
    return
  }
  const visible = state.windows.find((window) => window.visible)
  if (visible) {
    getBrowserWindow(visible.id)?.webContents.send('ui:open-create-dialog', {
      sourceWindowId: visible.id
    })
    focusWindow(visible.id)
    return
  }
  applyState(
    createNote(
      state,
      {
        title: '',
        content: '',
        color: 'yellow',
        placement: 'new-window'
      },
      { noteId: newId(), windowId: newId() },
      Date.now()
    )
  )
}

function registerIpc(): void {
  ipcMain.handle('state:get', () => state)

  ipcMain.handle('notes:create', (_event, input: CreateNoteInput) => {
    return applyState(createNote(state, input, { noteId: newId(), windowId: newId() }, Date.now()))
  })

  ipcMain.handle('notes:update', (_event, noteId: string, patch: UpdateNotePatch) => {
    return applyState(updateNote(state, noteId, patch, Date.now()))
  })

  ipcMain.handle('notes:delete', (_event, noteId: string) => {
    return applyState(deleteNote(state, noteId))
  })

  ipcMain.handle('notes:change-placement', (_event, input: ChangePlacementInput) => {
    return applyState(changePlacement(state, input, newId()))
  })

  ipcMain.handle('windows:set-active', (_event, windowId: string, noteId: string) => {
    return applyState(setActiveNote(state, windowId, noteId))
  })

  ipcMain.handle('windows:set-always-on-top', (_event, windowId: string, value: boolean) => {
    return applyState(setAlwaysOnTop(state, windowId, value))
  })

  ipcMain.handle('windows:hide', (_event, windowId: string) => {
    applyState(hideWindow(state, windowId))
  })

  ipcMain.handle('windows:minimize', (_event, windowId: string) => {
    getBrowserWindow(windowId)?.minimize()
  })

  ipcMain.handle('windows:update-bounds', (_event, windowId: string, bounds: WindowBounds) => {
    state = setWindowBounds(state, windowId, bounds)
    void persist()
    return state
  })

  ipcMain.handle('settings:update-placement', (_event, defaultPlacement: PlacementMode) => {
    return applyState({
      ...state,
      settings: { defaultPlacement }
    })
  })
}

function createTray(): void {
  tray = new Tray(iconImage())
  tray.setToolTip('付箋')
  tray.on('double-click', () => {
    void openCreateDialog()
  })
  rebuildTray()
}

app.setName('StickyNote')

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const visible = state.windows.find((window) => window.visible)
    if (visible) {
      focusWindow(visible.id)
      return
    }
    void openCreateDialog()
  })

  app.whenReady().then(async () => {
    registerIpc()
    state = seedWelcomeIfNeeded(await loadState())
    await persist()
    createTray()
    syncWindows()
    broadcastState(state)
  })
}

app.on('window-all-closed', () => {
  // Stay in the tray on every platform so Mac can use the same lifecycle later.
})

app.on('before-quit', () => {
  quitting = true
})

app.on('activate', () => {
  const visible = state.windows.find((window) => window.visible)
  if (visible) {
    focusWindow(visible.id)
    return
  }
  void openCreateDialog()
})
