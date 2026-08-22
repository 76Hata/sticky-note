import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BrowserWindow, type WebContents } from 'electron'
import { COLOR_HEX, MIN_WINDOW_SIZE, type AppState, type NoteWindowState } from '../shared/types'

const windows = new Map<string, BrowserWindow>()

function preloadPath(): string {
  const js = join(__dirname, '../preload/index.js')
  const mjs = join(__dirname, '../preload/index.mjs')
  const cjs = join(__dirname, '../preload/index.cjs')
  if (existsSync(mjs)) {
    return mjs
  }
  if (existsSync(cjs)) {
    return cjs
  }
  return js
}

function rendererUrl(windowId: string): { kind: 'url'; value: string } | { kind: 'file'; value: string } {
  const devServer = process.env['ELECTRON_RENDERER_URL']
  if (devServer) {
    const url = new URL(devServer)
    url.searchParams.set('windowId', windowId)
    return { kind: 'url', value: url.toString() }
  }
  return { kind: 'file', value: join(__dirname, '../renderer/index.html') }
}

export function getBrowserWindow(windowId: string): BrowserWindow | undefined {
  return windows.get(windowId)
}

export function findWindowIdByContents(contents: WebContents): string | undefined {
  for (const [windowId, browserWindow] of windows) {
    if (browserWindow.webContents.id === contents.id) {
      return windowId
    }
  }
  return undefined
}

export function broadcastState(state: AppState): void {
  for (const browserWindow of windows.values()) {
    if (!browserWindow.isDestroyed()) {
      browserWindow.webContents.send('state:changed', state)
    }
  }
}

export function focusWindow(windowId: string): void {
  const browserWindow = windows.get(windowId)
  if (!browserWindow || browserWindow.isDestroyed()) {
    return
  }
  if (browserWindow.isMinimized()) {
    browserWindow.restore()
  }
  browserWindow.show()
  browserWindow.focus()
}

export function createOrUpdateWindows(
  state: AppState,
  handlers: {
    onBoundsChanged: (windowId: string, bounds: NoteWindowState['bounds']) => void
    onClosed: (windowId: string) => void
  }
): void {
  const visible = state.windows.filter((window) => window.visible)
  const visibleIds = new Set(visible.map((window) => window.id))

  for (const [windowId, browserWindow] of windows) {
    if (!visibleIds.has(windowId) && !browserWindow.isDestroyed()) {
      browserWindow.removeAllListeners('close')
      browserWindow.close()
      windows.delete(windowId)
    }
  }

  for (const windowState of visible) {
    const existing = windows.get(windowState.id)
    if (existing && !existing.isDestroyed()) {
      applyWindowState(existing, windowState, state)
      continue
    }
    windows.set(windowState.id, spawnWindow(windowState, state, handlers))
  }
}

function spawnWindow(
  windowState: NoteWindowState,
  state: AppState,
  handlers: {
    onBoundsChanged: (windowId: string, bounds: NoteWindowState['bounds']) => void
    onClosed: (windowId: string) => void
  }
): BrowserWindow {
  const activeNote = state.notes.find((note) => note.id === windowState.activeNoteId)
  const browserWindow = new BrowserWindow({
    x: windowState.bounds.x,
    y: windowState.bounds.y,
    width: windowState.bounds.width,
    height: windowState.bounds.height,
    minWidth: MIN_WINDOW_SIZE.width,
    minHeight: MIN_WINDOW_SIZE.height,
    frame: false,
    show: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    alwaysOnTop: windowState.alwaysOnTop,
    backgroundColor: COLOR_HEX[activeNote?.color ?? 'yellow'],
    title: activeNote?.title || '無題',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  })

  const target = rendererUrl(windowState.id)
  if (target.kind === 'url') {
    void browserWindow.loadURL(target.value)
  } else {
    void browserWindow.loadFile(target.value, {
      query: { windowId: windowState.id }
    })
  }

  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
  })

  const persistBounds = (): void => {
    if (browserWindow.isDestroyed() || browserWindow.isMinimized()) {
      return
    }
    const bounds = browserWindow.getBounds()
    handlers.onBoundsChanged(windowState.id, {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height
    })
  }

  browserWindow.on('moved', persistBounds)
  browserWindow.on('resized', persistBounds)
  browserWindow.on('close', (event) => {
    event.preventDefault()
    handlers.onClosed(windowState.id)
  })

  return browserWindow
}

function applyWindowState(browserWindow: BrowserWindow, windowState: NoteWindowState, state: AppState): void {
  if (browserWindow.isAlwaysOnTop() !== windowState.alwaysOnTop) {
    browserWindow.setAlwaysOnTop(windowState.alwaysOnTop)
  }
  const activeNote = state.notes.find((note) => note.id === windowState.activeNoteId)
  browserWindow.setTitle(activeNote?.title || '無題')
  if (activeNote) {
    browserWindow.setBackgroundColor(COLOR_HEX[activeNote.color])
  }
  if (!browserWindow.isVisible()) {
    browserWindow.show()
  }
}

export function disposeAllWindows(): void {
  for (const browserWindow of windows.values()) {
    if (!browserWindow.isDestroyed()) {
      browserWindow.removeAllListeners('close')
      browserWindow.close()
    }
  }
  windows.clear()
}
