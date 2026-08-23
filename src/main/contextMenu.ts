import { BrowserWindow, Menu, dialog, type MenuItemConstructorOptions } from 'electron'
import { formatMessage, t, type Locale } from '../shared/i18n'
import { colorLabel, untitledLabel } from '../shared/labels'
import { listAttachTargets } from '../shared/layout'
import { NOTE_COLORS, type AppState, type NoteColor } from '../shared/types'

interface ContextMenuActions {
  createInNewWindow: () => void
  createAsTab: (targetWindowId: string) => void
  detachNote: (noteId: string) => void
  attachNote: (noteId: string, targetWindowId: string) => void
  changeColor: (noteId: string, color: NoteColor) => void
  setAlwaysOnTop: (windowId: string, value: boolean) => void
  deleteNote: (noteId: string) => void
  minimizeWindow: (windowId: string) => void
  hideWindow: (windowId: string) => void
  openAbout: () => void
  setLocale: (locale: Locale) => void
}

function windowTitle(state: AppState, windowId: string, locale: Locale): string {
  const windowState = state.windows.find((item) => item.id === windowId)
  const active = state.notes.find((note) => note.id === windowState?.activeNoteId)
  return untitledLabel(locale, active?.title ?? '')
}

export function popupNoteContextMenu(
  browserWindow: BrowserWindow,
  state: AppState,
  windowId: string,
  actions: ContextMenuActions
): void {
  const windowState = state.windows.find((item) => item.id === windowId)
  const note = state.notes.find((item) => item.id === windowState?.activeNoteId)
  if (!windowState || !note) {
    return
  }

  const locale = state.settings.locale
  const standalone = windowState.noteIds.length === 1
  const attachTargets = listAttachTargets(state, note.id)

  const template: MenuItemConstructorOptions[] = [
    {
      label: t(locale, 'menuAddWindow'),
      click: () => {
        actions.createInNewWindow()
      }
    },
    {
      label: t(locale, 'menuAddTab'),
      click: () => {
        actions.createAsTab(windowId)
      }
    },
    { type: 'separator' },
    {
      label: t(locale, 'menuPlacement'),
      submenu: [
        {
          label: t(locale, 'menuDetach'),
          enabled: !standalone,
          click: () => {
            actions.detachNote(note.id)
          }
        },
        attachTargets.length > 0
          ? {
              label: t(locale, 'menuAttach'),
              submenu: attachTargets.map((target) => ({
                label: formatMessage(t(locale, 'menuAttachTo'), {
                  title: windowTitle(state, target.id, locale),
                  count: target.noteIds.length
                }),
                click: () => {
                  actions.attachNote(note.id, target.id)
                }
              }))
            }
          : {
              label: t(locale, 'menuAttach'),
              enabled: false
            }
      ]
    },
    {
      label: t(locale, 'menuColor'),
      submenu: NOTE_COLORS.map((color) => ({
        label: colorLabel(locale, color),
        type: 'radio',
        checked: note.color === color,
        click: () => {
          actions.changeColor(note.id, color)
        }
      }))
    },
    {
      label: windowState.alwaysOnTop ? t(locale, 'menuUnpin') : t(locale, 'menuPin'),
      type: 'checkbox',
      checked: windowState.alwaysOnTop,
      click: () => {
        actions.setAlwaysOnTop(windowId, !windowState.alwaysOnTop)
      }
    },
    { type: 'separator' },
    {
      label: t(locale, 'trayLanguage'),
      submenu: [
        {
          label: t(locale, 'languageJapanese'),
          type: 'radio',
          checked: locale === 'ja',
          click: () => {
            actions.setLocale('ja')
          }
        },
        {
          label: t(locale, 'languageEnglish'),
          type: 'radio',
          checked: locale === 'en',
          click: () => {
            actions.setLocale('en')
          }
        }
      ]
    },
    { type: 'separator' },
    {
      label: t(locale, 'menuDelete'),
      click: () => {
        const result = dialog.showMessageBoxSync(browserWindow, {
          type: 'question',
          buttons: [t(locale, 'deleteCancel'), t(locale, 'menuDelete')],
          defaultId: 0,
          cancelId: 0,
          message: t(locale, 'deleteConfirm')
        })
        if (result === 1) {
          actions.deleteNote(note.id)
        }
      }
    },
    {
      label: t(locale, 'menuMinimize'),
      click: () => {
        actions.minimizeWindow(windowId)
      }
    },
    {
      label: t(locale, 'menuClose'),
      click: () => {
        actions.hideWindow(windowId)
      }
    },
    { type: 'separator' },
    {
      label: t(locale, 'menuAbout'),
      click: () => {
        actions.openAbout()
      }
    }
  ]

  Menu.buildFromTemplate(template).popup({ window: browserWindow })
}
