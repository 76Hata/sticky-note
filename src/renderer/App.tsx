import { t } from '@shared/i18n'
import { untitledLabel } from '@shared/labels'
import { listAttachTargets, overlayNotePatch } from '@shared/layout'
import type { AppState, UpdateNotePatch } from '@shared/types'
import { COLOR_HEX } from '@shared/types'
import { useEffect, useRef, useState } from 'react'
import { NoteContextMenu } from '@/features/notes/components/NoteContextMenu'
import { NoteEditor } from '@/features/notes/components/NoteEditor'
import { DragStrip } from '@/features/windows/components/DragStrip'
import { TabBar } from '@/features/windows/components/TabBar'
import { readWindowId } from '@/lib/windowId'

interface PendingEdit {
  noteId: string
  patch: UpdateNotePatch
}

function mergePending(state: AppState, pending: PendingEdit | null): AppState {
  if (!pending) {
    return state
  }
  return overlayNotePatch(state, pending.noteId, pending.patch)
}

export function App() {
  const [windowId] = useState(readWindowId)
  const [state, setState] = useState<AppState>(() => window.sticky.getStateNow())
  const [editing, setEditing] = useState(false)
  const [menuPoint, setMenuPoint] = useState<{ x: number; y: number } | null>(null)
  const pendingRef = useRef<PendingEdit | null>(null)

  const mergePatch = (noteId: string, patch: UpdateNotePatch): PendingEdit => {
    const current = pendingRef.current
    if (!current || current.noteId !== noteId) {
      return { noteId, patch }
    }
    return {
      noteId,
      patch: {
        ...(current.patch.title !== undefined ? { title: current.patch.title } : {}),
        ...(current.patch.content !== undefined ? { content: current.patch.content } : {}),
        ...(current.patch.color !== undefined ? { color: current.patch.color } : {}),
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.content !== undefined ? { content: patch.content } : {}),
        ...(patch.color !== undefined ? { color: patch.color } : {})
      }
    }
  }

  const persistNow = (noteId: string, patch: UpdateNotePatch): void => {
    const merged = mergePatch(noteId, patch)
    pendingRef.current = merged
    setState((currentState) => overlayNotePatch(currentState, noteId, merged.patch))
    void window.sticky.updateNote(noteId, merged.patch).then((saved) => {
      const pending = pendingRef.current
      if (!pending || pending.noteId !== noteId) {
        setState(saved)
        return
      }
      const note = saved.notes.find((item) => item.id === noteId)
      const caughtUp =
        (pending.patch.title === undefined || note?.title === pending.patch.title) &&
        (pending.patch.content === undefined || note?.content === pending.patch.content) &&
        (pending.patch.color === undefined || note?.color === pending.patch.color)
      if (caughtUp) {
        pendingRef.current = null
        setState(saved)
        return
      }
      setState(overlayNotePatch(saved, pending.noteId, pending.patch))
    })
  }

  const flushPending = (): void => {
    const pending = pendingRef.current
    if (!pending) {
      return
    }
    const saved = window.sticky.updateNoteNow(pending.noteId, pending.patch)
    pendingRef.current = null
    setState(saved)
  }

  useEffect(() => {
    document.documentElement.lang = state.settings.locale
  }, [state.settings.locale])

  useEffect(() => {
    const stopState = window.sticky.onStateChanged((next) => {
      setState(mergePending(next, pendingRef.current))
    })
    const stopFlush = window.sticky.onFlushRequest(() => {
      flushPending()
    })
    const onUnload = (): void => {
      flushPending()
    }
    window.addEventListener('beforeunload', onUnload)
    return () => {
      stopState()
      stopFlush()
      window.removeEventListener('beforeunload', onUnload)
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
        flushPending()
        void window.sticky.createNote({
          title: '',
          content: '',
          color: 'yellow',
          placement: 'new-window'
        })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const locale = state.settings.locale

  if (!windowState || !activeNote) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-black/50">
        {t(locale, 'windowClosed')}
      </div>
    )
  }

  const attachTargets = listAttachTargets(state, activeNote.id).flatMap((item) => {
    const active = state.notes.find((note) => note.id === item.activeNoteId)
    return [
      {
        id: item.id,
        title: untitledLabel(locale, active?.title ?? ''),
        noteCount: item.noteIds.length
      }
    ]
  })

  return (
    <div
      className="relative flex h-full flex-col"
      style={{ backgroundColor: COLOR_HEX[activeNote.color] }}
      onContextMenu={(event) => {
        event.preventDefault()
        event.stopPropagation()
        flushPending()
        setEditing(false)
        setMenuPoint({ x: event.clientX, y: event.clientY })
      }}
    >
      <DragStrip
        locale={locale}
        onMinimize={() => {
          flushPending()
          void window.sticky.minimizeWindow(windowId)
        }}
        onClose={() => {
          flushPending()
          void window.sticky.hideWindow(windowId)
        }}
      />
      <TabBar
        locale={locale}
        notes={notes}
        activeNoteId={activeNote.id}
        onSelect={(noteId) => {
          flushPending()
          setEditing(false)
          void window.sticky.setActiveNote(windowId, noteId)
        }}
        onReorder={(noteId, insertIndex) => {
          flushPending()
          void window.sticky.reorderNotes(windowId, noteId, insertIndex)
        }}
      />
      <NoteEditor
        locale={locale}
        note={activeNote}
        editing={editing}
        onStartEditing={() => {
          setMenuPoint(null)
          setEditing(true)
        }}
        onStopEditing={() => {
          flushPending()
          setEditing(false)
        }}
        onTitleChange={(title) => {
          persistNow(activeNote.id, { title })
        }}
        onContentChange={(content) => {
          persistNow(activeNote.id, { content })
        }}
      />
      {menuPoint ? (
        <NoteContextMenu
          locale={locale}
          x={menuPoint.x}
          y={menuPoint.y}
          standalone={windowState.noteIds.length === 1}
          alwaysOnTop={windowState.alwaysOnTop}
          currentColor={activeNote.color}
          attachTargets={attachTargets}
          onCreateWindow={() => {
            void window.sticky.createNote({
              title: '',
              content: '',
              color: 'yellow',
              placement: 'new-window'
            })
          }}
          onCreateTab={() => {
            void window.sticky.createNote({
              title: '',
              content: '',
              color: 'yellow',
              placement: 'existing-tab',
              targetWindowId: windowId
            })
          }}
          onDetach={() => {
            void window.sticky.changePlacement({ noteId: activeNote.id, mode: 'new-window' })
          }}
          onAttach={(targetWindowId) => {
            void window.sticky.changePlacement({
              noteId: activeNote.id,
              mode: 'existing-tab',
              targetWindowId
            })
          }}
          onChangeColor={(color) => {
            persistNow(activeNote.id, { color })
          }}
          onToggleAlwaysOnTop={() => {
            void window.sticky.setAlwaysOnTop(windowId, !windowState.alwaysOnTop)
          }}
          onSetLocale={(nextLocale) => {
            void window.sticky.updateLocale(nextLocale)
          }}
          onDelete={() => {
            if (window.confirm(t(locale, 'deleteConfirm'))) {
              pendingRef.current = null
              void window.sticky.deleteNote(activeNote.id)
            }
          }}
          onMinimize={() => {
            void window.sticky.minimizeWindow(windowId)
          }}
          onHide={() => {
            void window.sticky.hideWindow(windowId)
          }}
          onAbout={() => {
            void window.sticky.openAbout()
          }}
          onClose={() => {
            setMenuPoint(null)
          }}
        />
      ) : null}
    </div>
  )
}
