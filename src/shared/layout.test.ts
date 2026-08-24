import { describe, expect, it } from 'vitest'
import {
  changePlacement,
  createNote,
  deleteNote,
  findWindowByNoteId,
  getOrphanNoteIds,
  listAttachTargets,
  overlayNotePatch,
  reorderWindowNotes,
  revealWindows,
  updateNote
} from './layout'
import { createEmptyState, type AppState, type NoteWindowState } from './types'

function seedState(): AppState {
  const firstWindow: NoteWindowState = {
    id: 'win-1',
    noteIds: ['note-1'],
    activeNoteId: 'note-1',
    bounds: { x: 10, y: 10, width: 360, height: 440 },
    alwaysOnTop: true,
    visible: true
  }
  return {
    notes: [
      {
        id: 'note-1',
        title: '最初の付箋',
        content: 'hello',
        color: 'yellow',
        createdAt: 1,
        updatedAt: 1
      }
    ],
    windows: [firstWindow],
    settings: { defaultPlacement: 'new-window', locale: 'ja' }
  }
}

describe('createNote', () => {
  it('creates a standalone window when placement is new-window', () => {
    const next = createNote(
      seedState(),
      {
        title: '独立',
        content: 'body',
        color: 'blue',
        placement: 'new-window'
      },
      { noteId: 'note-2', windowId: 'win-2' },
      10
    )

    expect(next.notes).toHaveLength(2)
    expect(next.windows).toHaveLength(2)
    const created = next.windows.find((window) => window.id === 'win-2')
    expect(created?.noteIds).toEqual(['note-2'])
    expect(next.settings.defaultPlacement).toBe('new-window')
    expect(next.settings.locale).toBe('ja')
  })

  it('appends a tab to an existing window', () => {
    const next = createNote(
      seedState(),
      {
        title: 'タブ',
        content: 'tab',
        color: 'pink',
        placement: 'existing-tab',
        targetWindowId: 'win-1'
      },
      { noteId: 'note-2', windowId: 'unused' },
      10
    )

    expect(next.windows).toHaveLength(1)
    const window = next.windows[0]
    expect(window?.noteIds).toEqual(['note-1', 'note-2'])
    expect(window?.activeNoteId).toBe('note-2')
    expect(next.settings.defaultPlacement).toBe('existing-tab')
  })

  it('rejects tab placement without a target window', () => {
    expect(() =>
      createNote(
        createEmptyState(),
        {
          title: 'x',
          content: '',
          color: 'yellow',
          placement: 'existing-tab'
        },
        { noteId: 'n', windowId: 'w' },
        1
      )
    ).toThrow(/target window/i)
  })
})

describe('changePlacement', () => {
  it('detaches a tab into a new window', () => {
    const tabbed = createNote(
      seedState(),
      {
        title: 'タブ',
        content: '',
        color: 'green',
        placement: 'existing-tab',
        targetWindowId: 'win-1'
      },
      { noteId: 'note-2', windowId: 'unused' },
      10
    )

    const detached = changePlacement(tabbed, { noteId: 'note-2', mode: 'new-window' }, 'win-2')
    expect(detached.windows).toHaveLength(2)
    expect(findWindowByNoteId(detached, 'note-2')?.id).toBe('win-2')
    expect(findWindowByNoteId(detached, 'note-1')?.noteIds).toEqual(['note-1'])
  })

  it('moves a standalone note into another window as a tab', () => {
    const twoWindows = createNote(
      seedState(),
      {
        title: '二つ目',
        content: '',
        color: 'purple',
        placement: 'new-window'
      },
      { noteId: 'note-2', windowId: 'win-2' },
      10
    )

    const attached = changePlacement(
      twoWindows,
      { noteId: 'note-2', mode: 'existing-tab', targetWindowId: 'win-1' },
      'unused'
    )

    expect(attached.windows).toHaveLength(1)
    expect(attached.windows[0]?.noteIds).toEqual(['note-1', 'note-2'])
    expect(getOrphanNoteIds(attached)).toEqual([])
  })

  it('keeps a single-note window as-is when detaching', () => {
    const state = seedState()
    const next = changePlacement(state, { noteId: 'note-1', mode: 'new-window' }, 'win-x')
    expect(next.windows).toHaveLength(1)
    expect(next.windows[0]?.id).toBe('win-1')
  })
})

describe('update and delete', () => {
  it('updates note fields and timestamp', () => {
    const next = updateNote(seedState(), 'note-1', { title: '更新' }, 99)
    expect(next.notes[0]?.title).toBe('更新')
    expect(next.notes[0]?.updatedAt).toBe(99)
  })

  it('deletes a note and drops an empty window', () => {
    const next = deleteNote(seedState(), 'note-1')
    expect(next.notes).toEqual([])
    expect(next.windows).toEqual([])
  })
})

describe('listAttachTargets', () => {
  it('excludes the window that already owns the note', () => {
    const twoWindows = createNote(
      seedState(),
      {
        title: '二つ目',
        content: '',
        color: 'orange',
        placement: 'new-window'
      },
      { noteId: 'note-2', windowId: 'win-2' },
      10
    )
    const targets = listAttachTargets(twoWindows, 'note-1')
    expect(targets.map((window) => window.id)).toEqual(['win-2'])
  })
})

describe('reorderWindowNotes', () => {
  it('moves a tab between two others', () => {
    const withTabs = createNote(
      createNote(
        seedState(),
        { title: 'B', content: '', color: 'pink', placement: 'existing-tab', targetWindowId: 'win-1' },
        { noteId: 'note-2', windowId: 'unused' },
        2
      ),
      { title: 'C', content: '', color: 'blue', placement: 'existing-tab', targetWindowId: 'win-1' },
      { noteId: 'note-3', windowId: 'unused' },
      3
    )
    const reordered = reorderWindowNotes(withTabs, 'win-1', 'note-3', 1)
    expect(reordered.windows[0]?.noteIds).toEqual(['note-1', 'note-3', 'note-2'])
  })
})

describe('revealWindows', () => {
  it('makes hidden windows visible again', () => {
    const hidden: AppState = {
      ...seedState(),
      windows: seedState().windows.map((window) => ({ ...window, visible: false }))
    }
    const revealed = revealWindows(hidden)
    expect(revealed.windows[0]?.visible).toBe(true)
    expect(revealed.notes).toEqual(hidden.notes)
  })
})

describe('overlayNotePatch', () => {
  it('keeps in-progress text on top of a server snapshot', () => {
    const next = overlayNotePatch(seedState(), 'note-1', { content: '入力中' })
    expect(next.notes[0]?.content).toBe('入力中')
    expect(next.notes[0]?.title).toBe('最初の付箋')
  })
})
