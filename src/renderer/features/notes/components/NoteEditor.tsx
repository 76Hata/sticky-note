import type { Note } from '@shared/types'
import { MarkdownPreview } from './MarkdownPreview'

interface NoteEditorProps {
  note: Note
  editing: boolean
  onTitleChange: (title: string) => void
  onContentChange: (content: string) => void
}

export function NoteEditor({ note, editing, onTitleChange, onContentChange }: NoteEditorProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col px-3 pb-3">
      {editing ? (
        <label className="sr-only" htmlFor={`title-${note.id}`}>
          タイトル
        </label>
      ) : null}
      {editing ? (
        <input
          id={`title-${note.id}`}
          value={note.title}
          onChange={(event) => {
            onTitleChange(event.target.value)
          }}
          placeholder="タイトル"
          className="mb-2 rounded-md bg-white/40 px-2 py-1 text-sm font-semibold outline-none ring-0 placeholder:text-black/30 focus:bg-white/70"
        />
      ) : (
        <h1 className="mb-2 truncate px-1 text-sm font-semibold">{note.title.trim() || '無題'}</h1>
      )}
      {editing ? (
        <>
          <label className="sr-only" htmlFor={`body-${note.id}`}>
            本文
          </label>
          <textarea
            id={`body-${note.id}`}
            value={note.content}
            onChange={(event) => {
              onContentChange(event.target.value)
            }}
            placeholder="Markdown と mermaid が使えます"
            className="note-scroll min-h-0 flex-1 rounded-md bg-white/35 px-2 py-2 text-sm leading-6 outline-none focus:bg-white/65"
          />
        </>
      ) : (
        <div className="note-scroll min-h-0 flex-1 overflow-auto px-1">
          <MarkdownPreview content={note.content} />
        </div>
      )}
    </div>
  )
}
