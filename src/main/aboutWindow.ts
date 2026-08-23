import { BrowserWindow } from 'electron'
import { COLOR_HEX } from '../shared/types'
import { loadRendererPage, lockRendererNavigation, preloadPath } from './windows'

let aboutWindow: BrowserWindow | undefined

export function showAboutWindow(): void {
  if (aboutWindow && !aboutWindow.isDestroyed()) {
    if (aboutWindow.isMinimized()) {
      aboutWindow.restore()
    }
    aboutWindow.show()
    aboutWindow.focus()
    return
  }

  aboutWindow = new BrowserWindow({
    width: 360,
    height: 280,
    minWidth: 280,
    minHeight: 220,
    frame: false,
    show: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    backgroundColor: COLOR_HEX.yellow,
    title: '作者情報',
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  })

  loadRendererPage(aboutWindow, { page: 'about' })
  lockRendererNavigation(aboutWindow)
  aboutWindow.once('ready-to-show', () => {
    aboutWindow?.show()
  })
  aboutWindow.on('closed', () => {
    aboutWindow = undefined
  })
}

export function closeAboutWindow(): void {
  if (!aboutWindow || aboutWindow.isDestroyed()) {
    return
  }
  aboutWindow.close()
}

