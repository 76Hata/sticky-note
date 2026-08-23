import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BrowserWindow, Menu, Tray, app, ipcMain, nativeImage, shell } from 'electron'
import {
  changePlacement,
  createNote,
  createWelcomeContent,
  deleteNote,
  getOrphanNoteIds,
  hideWindow,
  reopenOrphanNote,
  revealWindows,
  setActiveNote,
  setAlwaysOnTop,
  setWindowBounds,
  updateNote
} from '../shared/layout'
import type { ChangePlacementInput, CreateNoteInput, PlacementMode, UpdateNotePatch } from '../shared/types'
import { createEmptyState, type AppState, type WindowBounds } from '../shared/types'
import { resolvedAuthorUrl, resolvedSafeHttpUrl } from '../shared/author'
import { closeAboutWindow, showAboutWindow } from './aboutWindow'
import { popupNoteContextMenu } from './contextMenu'
import { loadState, saveState } from './store'
import {
  beginWindowDrag,
  broadcastState,
  createOrUpdateWindows,
  disposeAllWindows,
  endWindowDrag,
  findWindowIdByContents,
  focusWindow,
  getBrowserWindow,
  moveWindowDrag
} from './windows'

let state: AppState = createEmptyState()
let tray: Tray | undefined
let quitting = false

function newId(): string {
  return crypto.randomUUID()
}

function persist(): void {
  saveState(state)
}

function applyNoteUpdate(noteId: string, patch: UpdateNotePatch, broadcast: boolean): AppState {
  state = updateNote(state, noteId, patch, Date.now())
  persist()
  if (broadcast) {
    syncWindows()
    broadcastState(state)
    rebuildTray()
  }
  return state
}

function revealAllWindows(): void {
  applyState(revealWindows(state))
}

function syncWindows(): void {
  createOrUpdateWindows(state, {
    onBoundsChanged: (windowId, bounds) => {
      state = setWindowBounds(state, windowId, bounds)
      persist()
    },
    onClosed: (windowId) => {
      if (quitting) {
        return
      }
      state = hideWindow(state, windowId)
      persist()
      syncWindows()
      broadcastState(state)
      rebuildTray()
    }
  })
}

function applyState(next: AppState): AppState {
  state = next
  persist()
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
          addBlankNote('new-window')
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
        label: 'すべての付箋を表示',
        click: () => {
          revealAllWindows()
        }
      },
      { type: 'separator' },
      {
        label: '作者について',
        click: () => {
          showAboutWindow()
        }
      },
      {
        label: '終了',
        click: () => {
          quitting = true
          closeAboutWindow()
          disposeAllWindows()
          app.quit()
        }
      }
    ])
  )
}

function addBlankNote(placement: 'new-window' | 'existing-tab', targetWindowId?: string): void {
  if (placement === 'existing-tab') {
    if (!targetWindowId) {
      return
    }
    applyState(
      createNote(
        state,
        {
          title: '',
          content: '',
          color: 'yellow',
          placement: 'existing-tab',
          targetWindowId
        },
        { noteId: newId(), windowId: newId() },
        Date.now()
      )
    )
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
    return applyNoteUpdate(noteId, patch, true)
  })

  ipcMain.on('notes:update-sync', (event, noteId: string, patch: UpdateNotePatch) => {
    const next = applyNoteUpdate(noteId, patch, false)
    event.returnValue = next
    queueMicrotask(() => {
      syncWindows()
      broadcastState(state)
      rebuildTray()
    })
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

  ipcMain.handle('windows:minimize-self', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })

  ipcMain.handle('about:open', () => {
    showAboutWindow()
  })

  ipcMain.handle('about:close', () => {
    closeAboutWindow()
  })

  ipcMain.handle('shell:open-external', async (_event, url: string) => {
    if (typeof url !== 'string') {
      return
    }
    const allowed = resolvedAuthorUrl(url)
    if (!allowed) {
      return
    }
    await shell.openExternal(allowed)
  })

  ipcMain.handle('shell:open-http', async (_event, url: string) => {
    if (typeof url !== 'string') {
      return
    }
    const allowed = resolvedSafeHttpUrl(url)
    if (!allowed) {
      return
    }
    await shell.openExternal(allowed)
  })

  ipcMain.handle('app:info', () => ({
    name: app.getName(),
    version: app.getVersion()
  }))

  ipcMain.on('windows:drag-start', (event) => {
    const browserWindow = BrowserWindow.fromWebContents(event.sender)
    if (!browserWindow) {
      return
    }
    beginWindowDrag(browserWindow)
  })

  ipcMain.on('windows:drag-move', (event) => {
    const browserWindow = BrowserWindow.fromWebContents(event.sender)
    if (!browserWindow) {
      return
    }
    moveWindowDrag(browserWindow)
  })

  ipcMain.on('windows:drag-end', (event) => {
    const browserWindow = BrowserWindow.fromWebContents(event.sender)
    if (!browserWindow) {
      return
    }
    const windowId = findWindowIdByContents(event.sender)
    endWindowDrag(browserWindow, (bounds) => {
      if (!windowId) {
        return
      }
      state = setWindowBounds(state, windowId, bounds)
      persist()
    })
  })

  ipcMain.handle('windows:update-bounds', (_event, windowId: string, bounds: WindowBounds) => {
    state = setWindowBounds(state, windowId, bounds)
    persist()
    return state
  })

  ipcMain.handle('settings:update-placement', (_event, defaultPlacement: PlacementMode) => {
    return applyState({
      ...state,
      settings: { defaultPlacement }
    })
  })

  ipcMain.on('menu:context', (event) => {
    const windowId = findWindowIdByContents(event.sender)
    const browserWindow = BrowserWindow.fromWebContents(event.sender)
    if (!windowId || !browserWindow) {
      return
    }
    popupNoteContextMenu(browserWindow, state, windowId, {
      createInNewWindow: () => {
        addBlankNote('new-window')
      },
      createAsTab: (targetWindowId) => {
        addBlankNote('existing-tab', targetWindowId)
      },
      detachNote: (noteId) => {
        applyState(changePlacement(state, { noteId, mode: 'new-window' }, newId()))
      },
      attachNote: (noteId, targetWindowId) => {
        applyState(changePlacement(state, { noteId, mode: 'existing-tab', targetWindowId }, newId()))
      },
      changeColor: (noteId, color) => {
        applyNoteUpdate(noteId, { color }, true)
      },
      setAlwaysOnTop: (id, value) => {
        applyState(setAlwaysOnTop(state, id, value))
      },
      deleteNote: (noteId) => {
        applyState(deleteNote(state, noteId))
      },
      minimizeWindow: (id) => {
        getBrowserWindow(id)?.minimize()
      },
      hideWindow: (id) => {
        applyState(hideWindow(state, id))
      },
      openAbout: () => {
        showAboutWindow()
      }
    })
  })
}

function createTray(): void {
  tray = new Tray(iconImage())
  tray.setToolTip('付箋')
  tray.on('double-click', () => {
    addBlankNote('new-window')
  })
  rebuildTray()
}

app.setName('StickyNote')
app.setPath('userData', join(app.getPath('appData'), 'StickyNote'))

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
    addBlankNote('new-window')
  })

  app.whenReady().then(() => {
    registerIpc()
    state = seedWelcomeIfNeeded(revealWindows(loadState()))
    persist()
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
  closeAboutWindow()
  persist()
})

app.on('activate', () => {
  const visible = state.windows.find((window) => window.visible)
  if (visible) {
    focusWindow(visible.id)
    return
  }
  addBlankNote('new-window')
})
