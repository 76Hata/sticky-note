import { t, type Locale } from '@shared/i18n'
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
}

const TAB_GAP_PX = 4
const CONTROL_SLOT_PX = 44

function measureTabWidths(track: HTMLElement): number[] {
  return [...track.querySelectorAll<HTMLElement>('[data-note-tab]')].map((tab) => tab.offsetWidth)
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

export function TabBar({ locale, notes, activeNoteId, onSelect }: TabBarProps) {
  const rowRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [start, setStart] = useState(0)
  const [widths, setWidths] = useState<number[]>([])
  const [rowWidth, setRowWidth] = useState(0)
  const [trackedActiveId, setTrackedActiveId] = useState(activeNoteId)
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
      if (notes.length <= 1) {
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

  if (notes.length <= 1) {
    return null
  }

  const { overflows, overflow } = resolveOverflow(notes, start, widths, rowWidth)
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
            {notes.map((note) => {
              const selected = note.id === activeNoteId
              return (
                <button
                  key={note.id}
                  type="button"
                  data-note-tab=""
                  role="tab"
                  aria-selected={selected}
                  title={untitledLabel(locale, note.title)}
                  className={`min-w-[3em] max-w-[8rem] shrink-0 truncate rounded-t-md px-1.5 py-1 ${
                    selected ? 'bg-white/70 font-semibold' : 'bg-black/5 hover:bg-white/40'
                  }`}
                  onClick={() => {
                    onSelect(note.id)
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
