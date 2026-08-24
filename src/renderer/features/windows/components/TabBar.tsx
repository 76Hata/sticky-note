import { t, type Locale } from '@shared/i18n'
import { insertIndexFromX, moveNoteId, tabMidpoints } from '@shared/tabReorder'
import type { Note } from '@shared/types'
import {
  countVisibleFromStart,
  revealTabIndex,
  shiftTabStart,
  tabOverflowState,
  tabViewportPx,
  tabsOverflowRow,
  trackOffsetPx,
  wheelTabDelta
} from '@shared/tabOverflow'
import { untitledLabel } from '@/lib/labels'
import { useEffect, useRef, useState } from 'react'

interface TabBarProps {
  locale: Locale
  notes: Note[]
  activeNoteId: string
  onSelect: (noteId: string) => void
  onReorder: (noteId: string, insertIndex: number) => void
}

const TAB_GAP_PX = 4
const CONTROL_SLOT_PX = 44
const DRAG_THRESHOLD_PX = 6

interface TabPress {
  noteId: string
  x: number
  y: number
}

interface TabDrag {
  noteId: string
  insertIndex: number
  midpoints: number[]
}

function measureTabWidths(track: HTMLElement): number[] {
  return [...track.querySelectorAll<HTMLElement>('[data-note-tab]')].map((tab) => tab.offsetWidth)
}

function remainingTabMidpoints(track: HTMLElement, draggingId: string): number[] {
  const rects = [...track.querySelectorAll<HTMLElement>('[data-note-tab]')]
    .filter((tab) => tab.dataset.noteId !== draggingId)
    .map((tab) => tab.getBoundingClientRect())
  return tabMidpoints(rects)
}

function resolveOverflow(notes: readonly Note[], start: number, widths: readonly number[], rowWidth: number) {
  const overflows = tabsOverflowRow(widths, rowWidth, TAB_GAP_PX)
  const available = tabViewportPx(rowWidth, overflows, CONTROL_SLOT_PX)
  const fitted =
    widths.length === notes.length
      ? countVisibleFromStart(widths, start, available, TAB_GAP_PX)
      : notes.length
  return {
    overflows,
    overflow: tabOverflowState(notes.length, start, fitted)
  }
}

export function TabBar({ locale, notes, activeNoteId, onSelect, onReorder }: TabBarProps) {
  const rowRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const pressRef = useRef<TabPress | null>(null)
  const dragRef = useRef<TabDrag | null>(null)
  const [start, setStart] = useState(0)
  const [widths, setWidths] = useState<number[]>([])
  const [rowWidth, setRowWidth] = useState(0)
  const [trackedActiveId, setTrackedActiveId] = useState(activeNoteId)
  const [drag, setDrag] = useState<TabDrag | null>(null)
  const measureKey = notes.map((note) => `${note.id}:${note.title}`).join('|')

  if (activeNoteId !== trackedActiveId) {
    setTrackedActiveId(activeNoteId)
    if (notes.length > 1 && widths.length === notes.length && rowWidth > 0) {
      const { overflow } = resolveOverflow(notes, start, widths, rowWidth)
      const activeIndex = notes.findIndex((note) => note.id === activeNoteId)
      setStart(revealTabIndex(activeIndex, overflow.start, overflow.visibleCount, notes.length))
    }
  }

  useEffect(() => {
    const row = rowRef.current
    const track = trackRef.current
    if (!row || !track) {
      return
    }
    const observer = new ResizeObserver(() => {
      setRowWidth(row.clientWidth)
      setWidths(measureTabWidths(track))
    })
    observer.observe(row)
    observer.observe(track)
    return () => {
      observer.disconnect()
    }
  }, [measureKey])

  useEffect(() => {
    const row = rowRef.current
    if (!row) {
      return
    }
    const onWheel = (event: WheelEvent): void => {
      if (notes.length <= 1 || dragRef.current) {
        return
      }
      const direction = wheelTabDelta(event.deltaX, event.deltaY)
      if (direction === 0) {
        return
      }
      event.preventDefault()
      setStart((current) => {
        const { overflows, overflow } = resolveOverflow(notes, current, widths, rowWidth)
        if (!overflows) {
          return 0
        }
        return shiftTabStart(current, direction, notes.length, overflow.visibleCount)
      })
    }
    row.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      row.removeEventListener('wheel', onWheel)
    }
  }, [notes, rowWidth, widths])

  useEffect(() => {
    const onMove = (event: PointerEvent): void => {
      const press = pressRef.current
      const track = trackRef.current
      if (!press || !track) {
        return
      }
      const current = dragRef.current
      if (!current) {
        const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y)
        if (distance < DRAG_THRESHOLD_PX) {
          return
        }
        const next: TabDrag = {
          noteId: press.noteId,
          midpoints: remainingTabMidpoints(track, press.noteId),
          insertIndex: insertIndexFromX(remainingTabMidpoints(track, press.noteId), event.clientX)
        }
        dragRef.current = next
        setDrag(next)
        return
      }
      const insertIndex = insertIndexFromX(current.midpoints, event.clientX)
      if (insertIndex === current.insertIndex) {
        return
      }
      const next = { ...current, insertIndex }
      dragRef.current = next
      setDrag(next)
    }
    const onUp = (): void => {
      const press = pressRef.current
      const current = dragRef.current
      pressRef.current = null
      dragRef.current = null
      setDrag(null)
      if (!press) {
        return
      }
      if (current) {
        onReorder(current.noteId, current.insertIndex)
        return
      }
      onSelect(press.noteId)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [onReorder, onSelect])

  if (notes.length <= 1) {
    return null
  }

  const previewIds = drag ? moveNoteId(notes.map((note) => note.id), drag.noteId, drag.insertIndex) : notes.map((note) => note.id)
  const displayNotes = previewIds.flatMap((noteId) => {
    const note = notes.find((item) => item.id === noteId)
    return note ? [note] : []
  })
  const { overflows, overflow } = resolveOverflow(displayNotes, start, widths, rowWidth)
  const offset = trackOffsetPx(widths, overflow.start, TAB_GAP_PX)

  return (
    <div className="app-no-drag px-2 pb-1">
      <div ref={rowRef} className="flex items-end">
        <div className="min-w-0 flex-1 overflow-hidden" role="tablist" aria-label={t(locale, 'tabList')}>
          <div
            ref={trackRef}
            className="flex w-max gap-1 text-xs"
            style={{ transform: `translateX(-${offset}px)` }}
          >
            {displayNotes.map((note) => {
              const selected = note.id === activeNoteId
              const dragging = drag?.noteId === note.id
              return (
                <button
                  key={note.id}
                  type="button"
                  data-note-tab=""
                  data-note-id={note.id}
                  role="tab"
                  aria-selected={selected}
                  aria-grabbed={dragging}
                  title={`${untitledLabel(locale, note.title)} — ${t(locale, 'tabReorder')}`}
                  className={`min-w-[3em] max-w-[8rem] shrink-0 truncate rounded-t-md px-1.5 py-1 ${
                    selected ? 'bg-white/70 font-semibold' : 'bg-black/5 hover:bg-white/40'
                  } ${dragging ? 'cursor-grabbing opacity-70' : 'cursor-grab'}`}
                  onPointerDown={(event) => {
                    if (event.button !== 0) {
                      return
                    }
                    pressRef.current = { noteId: note.id, x: event.clientX, y: event.clientY }
                  }}
                >
                  {untitledLabel(locale, note.title)}
                </button>
              )
            })}
          </div>
        </div>
        {overflows ? (
          <div className="flex h-6 w-[44px] shrink-0 items-center justify-end">
            {overflow.canGoLeft ? (
              <button
                type="button"
                className="rounded px-1 py-1 text-xs hover:bg-black/10"
                aria-label={t(locale, 'tabPrev')}
                onClick={() => {
                  setStart((current) => shiftTabStart(current, -1, notes.length, overflow.visibleCount))
                }}
              >
                ◀
              </button>
            ) : null}
            {overflow.canGoRight ? (
              <button
                type="button"
                className="rounded px-1 py-1 text-xs hover:bg-black/10"
                aria-label={t(locale, 'tabNext')}
                onClick={() => {
                  setStart((current) => shiftTabStart(current, 1, notes.length, overflow.visibleCount))
                }}
              >
                ▶
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
