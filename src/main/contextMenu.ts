import { BrowserWindow, Menu, dialog, type MenuItemConstructorOptions } from 'electron'
import { listAttachTargets } from '../shared/layout'
import { COLOR_LABELS, untitledLabel } from '../shared/labels'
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
}

function windowTitle(state: AppState, windowId: string): string {
  const windowState = state.windows.find((item) => item.id === windowId)
  const active = state.notes.find((note) => note.id === windowState?.activeNoteId)
  return untitledLabel(active?.title ?? '')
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

  const standalone = windowState.noteIds.length === 1
  const attachTargets = listAttachTargets(state, note.id)

  const template: MenuItemConstructorOptions[] = [
    {
      label: '新しいウィンドウで追加',
      click: () => {
        actions.createInNewWindow()
      }
    },
    {
      label: 'このウィンドウにタブとして追加',
      click: () => {
        actions.createAsTab(windowId)
      }
    },
    { type: 'separator' },
    {
      label: '表示形式',
      submenu: [
        {
          label: '独立ウィンドウにする',
          enabled: !standalone,
          click: () => {
            actions.detachNote(note.id)
          }
        },
        attachTargets.length > 0
          ? {
              label: '既存ウィンドウのタブにする',
              submenu: attachTargets.map((target) => ({
                label: `${windowTitle(state, target.id)}（${target.noteIds.length}）`,
                click: () => {
                  actions.attachNote(note.id, target.id)
                }
              }))
            }
          : {
              label: '既存ウィンドウのタブにする',
              enabled: false
            }
      ]
    },
    {
      label: '色',
      submenu: NOTE_COLORS.map((color) => ({
        label: COLOR_LABELS[color],
        type: 'radio',
        checked: note.color === color,
        click: () => {
          actions.changeColor(note.id, color)
        }
      }))
    },
    {
      label: '最前面に固定',
      type: 'checkbox',
      checked: windowState.alwaysOnTop,
      click: () => {
        actions.setAlwaysOnTop(windowId, !windowState.alwaysOnTop)
      }
    },
    { type: 'separator' },
    {
      label: '削除',
      click: () => {
        const result = dialog.showMessageBoxSync(browserWindow, {
          type: 'question',
          buttons: ['キャンセル', '削除'],
          defaultId: 0,
          cancelId: 0,
          message: 'この付箋を削除しますか？'
        })
        if (result === 1) {
          actions.deleteNote(note.id)
        }
      }
    },
    {
      label: '最小化',
      click: () => {
        actions.minimizeWindow(windowId)
      }
    },
    {
      label: '閉じる',
      click: () => {
        actions.hideWindow(windowId)
      }
    },
    { type: 'separator' },
    {
      label: '作者について',
      click: () => {
        actions.openAbout()
      }
    }
  ]

  Menu.buildFromTemplate(template).popup({ window: browserWindow })
}
