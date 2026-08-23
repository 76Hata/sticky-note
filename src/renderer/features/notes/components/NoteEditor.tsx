import { t, type Locale } from '@shared/i18n'
import { untitledLabel } from '@shared/labels'
import type { Note } from '@shared/types'
import { useEffect, useRef } from 'react'
import { useWindowDrag } from '@/features/windows/hooks/useWindowDrag'
import { MarkdownPreview } from './MarkdownPreview'

interface NoteEditorProps {
  locale: Locale
  note: Note
  editing: boolean
  onStartEditing: () => void
  onStopEditing: () => void
  onTitleChange: (title: string) => void
  onContentChange: (content: string) => void
}

export function NoteEditor({
  locale,
  note,
  editing,
  onStartEditing,
  onStopEditing,
  onTitleChange,
  onContentChange
}: NoteEditorProps) {
  const bodyRef = useRef<HTMLTextAreaElement | null>(null)
  const dragHandlers = useWindowDrag({
    enabled: !editing,
    onClick: onStartEditing
  })

  useEffect(() => {
    if (editing) {
      bodyRef.current?.focus()
    }
  }, [editing, note.id])

  if (editing) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col px-3 pb-3"
        onBlur={(event) => {
          const next = event.relatedTarget
          if (next instanceof Node && event.currentTarget.contains(next)) {
            return
          }
          onStopEditing()
        }}
      >
        <label className="sr-only" htmlFor={`title-${note.id}`}>
          {t(locale, 'titleLabel')}
        </label>
        <input
          id={`title-${note.id}`}
          value={note.title}
          onChange={(event) => {
            onTitleChange(event.target.value)
          }}
          placeholder={t(locale, 'titlePlaceholder')}
          className="mb-2 rounded-md bg-white/40 px-2 py-1 text-sm font-semibold outline-none ring-0 placeholder:text-black/30 focus:bg-white/70"
        />
        <label className="sr-only" htmlFor={`body-${note.id}`}>
          {t(locale, 'bodyLabel')}
        </label>
        <textarea
          id={`body-${note.id}`}
          ref={bodyRef}
          value={note.content}
          onChange={(event) => {
            onContentChange(event.target.value)
          }}
          placeholder={t(locale, 'bodyPlaceholder')}
          className="note-scroll min-h-0 flex-1 rounded-md bg-white/35 px-2 py-2 text-sm leading-6 outline-none focus:bg-white/65"
        />
      </div>
    )
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={t(locale, 'clickToEdit')}
      className="note-scroll mx-2 mb-2 min-h-0 flex-1 cursor-grab overflow-auto rounded-md px-2 py-1 text-left select-none active:cursor-grabbing"
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onStartEditing()
        }
      }}
      {...dragHandlers}
    >
      <h1 className="mb-2 truncate text-sm font-semibold">{untitledLabel(locale, note.title)}</h1>
      <MarkdownPreview locale={locale} content={note.content} />
    </div>
  )
}
