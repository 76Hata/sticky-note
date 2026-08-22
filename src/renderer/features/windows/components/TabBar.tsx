import type { Note } from '@shared/types'
import { untitledLabel } from '@/lib/labels'

interface TabBarProps {
  notes: Note[]
  activeNoteId: string
  onSelect: (noteId: string) => void
}

export function TabBar({ notes, activeNoteId, onSelect }: TabBarProps) {
  if (notes.length <= 1) {
    return null
  }

  return (
    <div className="app-no-drag flex gap-1 overflow-x-auto px-2 pb-1" role="tablist" aria-label="付箋タブ">
      {notes.map((note) => {
        const selected = note.id === activeNoteId
        return (
          <button
            key={note.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`max-w-[8rem] truncate rounded-t-md px-2 py-1 text-xs ${
              selected ? 'bg-white/70 font-semibold' : 'bg-black/5 hover:bg-white/40'
            }`}
            onClick={() => {
              onSelect(note.id)
            }}
          >
            {untitledLabel(note.title)}
          </button>
        )
      })}
    </div>
  )
}
