import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { BrowserWindow, screen, type WebContents } from 'electron'
import { untitledLabel } from '../shared/i18n'
import { COLOR_HEX, MIN_WINDOW_SIZE, type AppState, type NoteWindowState } from '../shared/types'

const windows = new Map<string, BrowserWindow>()
const dragSessions = new Map<
  number,
  { offsetX: number; offsetY: number; width: number; height: number }
>()

function cursorPoint(): Electron.Point {
  return screen.getCursorScreenPoint()
}

export function preloadPath(): string {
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

export function lockRendererNavigation(browserWindow: BrowserWindow): void {
  browserWindow.webContents.on('will-navigate', (event, url) => {
    const devServer = process.env['ELECTRON_RENDERER_URL']
    const allowed = url.startsWith('file:') || (devServer !== undefined && url.startsWith(devServer))
    if (!allowed) {
      event.preventDefault()
    }
  })
  browserWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
}

export function loadRendererPage(browserWindow: BrowserWindow, query: Record<string, string>): void {
  const devServer = process.env['ELECTRON_RENDERER_URL']
  if (devServer) {
    const url = new URL(devServer)
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value)
    }
    void browserWindow.loadURL(url.toString())
    return
  }
  void browserWindow.loadFile(join(__dirname, '../renderer/index.html'), { query })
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
  const remainingIds = new Set(state.windows.map((window) => window.id))

  for (const [windowId, browserWindow] of windows) {
    if (!remainingIds.has(windowId)) {
      if (!browserWindow.isDestroyed()) {
        browserWindow.removeAllListeners('close')
        browserWindow.close()
      }
      windows.delete(windowId)
    }
  }

  for (const windowState of state.windows) {
    const existing = windows.get(windowState.id)
    if (existing && !existing.isDestroyed()) {
      applyWindowState(existing, windowState, state)
      continue
    }
    if (windowState.visible) {
      windows.set(windowState.id, spawnWindow(windowState, state, handlers))
    }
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
    skipTaskbar: true,
    fullscreenable: false,
    autoHideMenuBar: true,
    alwaysOnTop: windowState.alwaysOnTop,
    backgroundColor: COLOR_HEX[activeNote?.color ?? 'yellow'],
    title: untitledLabel(state.settings.locale, activeNote?.title ?? ''),
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  })

  loadRendererPage(browserWindow, { windowId: windowState.id })
  lockRendererNavigation(browserWindow)

  browserWindow.once('ready-to-show', () => {
    browserWindow.show()
  })

  const persistBounds = (): void => {
    if (
      browserWindow.isDestroyed() ||
      browserWindow.isMinimized() ||
      dragSessions.has(browserWindow.id)
    ) {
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
    if (!browserWindow.isDestroyed()) {
      browserWindow.webContents.send('ui:flush')
    }
    handlers.onClosed(windowState.id)
  })

  return browserWindow
}

function applyWindowState(browserWindow: BrowserWindow, windowState: NoteWindowState, state: AppState): void {
  browserWindow.setSkipTaskbar(true)
  if (browserWindow.isAlwaysOnTop() !== windowState.alwaysOnTop) {
    browserWindow.setAlwaysOnTop(windowState.alwaysOnTop)
  }
  const activeNote = state.notes.find((note) => note.id === windowState.activeNoteId)
  browserWindow.setTitle(untitledLabel(state.settings.locale, activeNote?.title ?? ''))
  if (activeNote) {
    browserWindow.setBackgroundColor(COLOR_HEX[activeNote.color])
  }
  if (windowState.visible) {
    if (browserWindow.isMinimized()) {
      browserWindow.restore()
    }
    if (!browserWindow.isVisible()) {
      browserWindow.show()
    }
    return
  }
  if (browserWindow.isVisible() || browserWindow.isMinimized()) {
    browserWindow.hide()
  }
}

export function beginWindowDrag(browserWindow: BrowserWindow): void {
  const cursor = cursorPoint()
  const bounds = browserWindow.getBounds()
  dragSessions.set(browserWindow.id, {
    offsetX: cursor.x - bounds.x,
    offsetY: cursor.y - bounds.y,
    width: bounds.width,
    height: bounds.height
  })
}

export function moveWindowDrag(browserWindow: BrowserWindow): void {
  const session = dragSessions.get(browserWindow.id)
  if (!session) {
    return
  }
  const cursor = cursorPoint()
  browserWindow.setBounds(
    {
      x: Math.round(cursor.x - session.offsetX),
      y: Math.round(cursor.y - session.offsetY),
      width: session.width,
      height: session.height
    },
    false
  )
}

export function endWindowDrag(
  browserWindow: BrowserWindow,
  onBoundsChanged: (bounds: NoteWindowState['bounds']) => void
): void {
  const session = dragSessions.get(browserWindow.id)
  dragSessions.delete(browserWindow.id)
  if (browserWindow.isDestroyed()) {
    return
  }
  const current = browserWindow.getBounds()
  onBoundsChanged({
    x: current.x,
    y: current.y,
    width: session?.width ?? current.width,
    height: session?.height ?? current.height
  })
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
