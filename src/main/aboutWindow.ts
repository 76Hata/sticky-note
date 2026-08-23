import { BrowserWindow } from 'electron'
import { t, type Locale } from '../shared/i18n'
import { COLOR_HEX } from '../shared/types'
import { loadRendererPage, lockRendererNavigation, preloadPath } from './windows'

let aboutWindow: BrowserWindow | undefined

export function showAboutWindow(locale: Locale): void {
  if (aboutWindow && !aboutWindow.isDestroyed()) {
    aboutWindow.setTitle(t(locale, 'aboutTitle'))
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
    skipTaskbar: true,
    fullscreenable: false,
    autoHideMenuBar: true,
    backgroundColor: COLOR_HEX.yellow,
    title: t(locale, 'aboutTitle'),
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

export function setAboutWindowTitle(locale: Locale): void {
  if (!aboutWindow || aboutWindow.isDestroyed()) {
    return
  }
  aboutWindow.setTitle(t(locale, 'aboutTitle'))
}

export function closeAboutWindow(): void {
  if (!aboutWindow || aboutWindow.isDestroyed()) {
    return
  }
  aboutWindow.close()
}
