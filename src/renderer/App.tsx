import { listAttachTargets } from '@shared/layout'
import type { AppState, NoteColor } from '@shared/types'
import { COLOR_HEX, createEmptyState } from '@shared/types'
import { useEffect, useRef, useState } from 'react'
import { CreateNoteDialog } from '@/features/notes/components/CreateNoteDialog'
import { DisplayModeMenu } from '@/features/notes/components/DisplayModeMenu'
import { NoteEditor } from '@/features/notes/components/NoteEditor'
import { TabBar } from '@/features/windows/components/TabBar'
import { TitleBar } from '@/features/windows/components/TitleBar'
import { untitledLabel } from '@/lib/labels'
import { readWindowId } from '@/lib/windowId'

const SAVE_DELAY_MS = 280

function windowOption(state: AppState, windowId: string): { id: string; title: string; noteCount: number } | undefined {
  const windowState = state.windows.find((item) => item.id === windowId)
  if (!windowState) {
    return undefined
  }
  const active = state.notes.find((note) => note.id === windowState.activeNoteId)
  return {
    id: windowState.id,
    title: untitledLabel(active?.title ?? ''),
    noteCount: windowState.noteIds.length
  }
}

export function App() {
  const [windowId] = useState(readWindowId)
  const [state, setState] = useState<AppState>(createEmptyState)
  const [editing, setEditing] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [placementOpen, setPlacementOpen] = useState(false)
  const saveTimer = useRef<number | null>(null)

  useEffect(() => {
    let cancelled = false
    void window.sticky.getState().then((next) => {
      if (!cancelled) {
        setState(next)
      }
    })
    const stopState = window.sticky.onStateChanged((next) => {
      setState(next)
    })
    const stopDialog = window.sticky.onOpenCreateDialog(() => {
      setCreateOpen(true)
    })
    return () => {
      cancelled = true
      stopState()
      stopDialog()
      if (saveTimer.current !== null) {
        window.clearTimeout(saveTimer.current)
      }
    }
  }, [])

  const windowState = state.windows.find((item) => item.id === windowId)
  const notes = (windowState?.noteIds ?? [])
    .map((noteId) => state.notes.find((note) => note.id === noteId))
    .filter((note): note is NonNullable<typeof note> => note !== undefined)
  const activeNote = notes.find((note) => note.id === windowState?.activeNoteId) ?? notes[0]

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const withMod = event.ctrlKey || event.metaKey
      if (withMod && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        setCreateOpen(true)
      }
      if (withMod && event.key.toLowerCase() === 'e') {
        event.preventDefault()
        setEditing((value) => !value)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const queueUpdate = (noteId: string, patch: { title?: string; content?: string; color?: NoteColor }): void => {
    if (saveTimer.current !== null) {
      window.clearTimeout(saveTimer.current)
    }
    saveTimer.current = window.setTimeout(() => {
      void window.sticky.updateNote(noteId, patch)
    }, SAVE_DELAY_MS)
  }

  if (!windowState || !activeNote) {
    return <div className="flex h-full items-center justify-center text-sm text-black/50">このウィンドウは閉じられました</div>
  }

  const attachTargets = listAttachTargets(state, activeNote.id)
    .map((item) => windowOption(state, item.id))
    .filter((item): item is NonNullable<typeof item> => item !== undefined)
  const existingWindows = state.windows
    .filter((item) => item.visible)
    .map((item) => windowOption(state, item.id))
    .filter((item): item is NonNullable<typeof item> => item !== undefined)
  const isStandalone = windowState.noteIds.length === 1

  return (
    <div className="relative flex h-full flex-col" style={{ backgroundColor: COLOR_HEX[activeNote.color] }}>
      <TitleBar
        alwaysOnTop={windowState.alwaysOnTop}
        editing={editing}
        color={activeNote.color}
        placementOpen={placementOpen}
        onToggleAlwaysOnTop={() => {
          void window.sticky.setAlwaysOnTop(windowId, !windowState.alwaysOnTop)
        }}
        onToggleEditing={() => {
          setEditing((value) => !value)
        }}
        onTogglePlacement={() => {
          setPlacementOpen((value) => !value)
        }}
        onChangeColor={(color) => {
          void window.sticky.updateNote(activeNote.id, { color })
        }}
        onCreate={() => {
          setCreateOpen(true)
        }}
        onDelete={() => {
          if (window.confirm('この付箋を削除しますか？')) {
            void window.sticky.deleteNote(activeNote.id)
          }
        }}
        onMinimize={() => {
          void window.sticky.minimizeWindow(windowId)
        }}
        onHide={() => {
          void window.sticky.hideWindow(windowId)
        }}
      />
      {placementOpen ? (
        <DisplayModeMenu
          currentWindow={windowState}
          isStandalone={isStandalone}
          attachTargets={attachTargets}
          onDetach={() => {
            setPlacementOpen(false)
            void window.sticky.changePlacement({ noteId: activeNote.id, mode: 'new-window' })
          }}
          onAttach={(targetWindowId) => {
            setPlacementOpen(false)
            void window.sticky.changePlacement({
              noteId: activeNote.id,
              mode: 'existing-tab',
              targetWindowId
            })
          }}
        />
      ) : null}
      <TabBar
        notes={notes}
        activeNoteId={activeNote.id}
        onSelect={(noteId) => {
          void window.sticky.setActiveNote(windowId, noteId)
        }}
      />
      <NoteEditor
        note={activeNote}
        editing={editing}
        onTitleChange={(title) => {
          setState((current) => ({
            ...current,
            notes: current.notes.map((note) => (note.id === activeNote.id ? { ...note, title } : note))
          }))
          queueUpdate(activeNote.id, { title })
        }}
        onContentChange={(content) => {
          setState((current) => ({
            ...current,
            notes: current.notes.map((note) => (note.id === activeNote.id ? { ...note, content } : note))
          }))
          queueUpdate(activeNote.id, { content })
        }}
      />
      <CreateNoteDialog
        key={createOpen ? 'open' : 'closed'}
        open={createOpen}
        defaultPlacement={state.settings.defaultPlacement}
        defaultTargetWindowId={windowId}
        existingWindows={existingWindows}
        onClose={() => {
          setCreateOpen(false)
        }}
        onSubmit={(input) => {
          setCreateOpen(false)
          if (input.placement === 'existing-tab') {
            const targetWindowId = input.targetWindowId
            if (!targetWindowId) {
              return
            }
            void window.sticky.createNote({
              title: input.title,
              content: '',
              color: input.color,
              placement: 'existing-tab',
              targetWindowId
            })
            return
          }
          void window.sticky.createNote({
            title: input.title,
            content: '',
            color: input.color,
            placement: 'new-window'
          })
        }}
      />
    </div>
  )
}
