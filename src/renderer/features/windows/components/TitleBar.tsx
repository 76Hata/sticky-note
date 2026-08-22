import { NOTE_COLORS, type NoteColor } from '@shared/types'
import { COLOR_HEX } from '@shared/types'
import { COLOR_LABELS } from '@/lib/labels'

interface TitleBarProps {
  alwaysOnTop: boolean
  editing: boolean
  color: NoteColor
  placementOpen: boolean
  onToggleAlwaysOnTop: () => void
  onToggleEditing: () => void
  onTogglePlacement: () => void
  onChangeColor: (color: NoteColor) => void
  onCreate: () => void
  onDelete: () => void
  onMinimize: () => void
  onHide: () => void
}

export function TitleBar({
  alwaysOnTop,
  editing,
  color,
  placementOpen,
  onToggleAlwaysOnTop,
  onToggleEditing,
  onTogglePlacement,
  onChangeColor,
  onCreate,
  onDelete,
  onMinimize,
  onHide
}: TitleBarProps) {
  return (
    <header className="app-drag flex items-center gap-1 px-2 pt-2 pb-1">
      <div className="app-no-drag flex min-w-0 flex-1 flex-wrap items-center gap-1">
        <button
          type="button"
          className="rounded px-1.5 py-0.5 text-xs hover:bg-black/10"
          onClick={onCreate}
          aria-label="新しい付箋"
          title="新しい付箋"
        >
          ＋
        </button>
        <button
          type="button"
          className={`rounded px-1.5 py-0.5 text-xs hover:bg-black/10 ${placementOpen ? 'bg-black/10' : ''}`}
          onClick={onTogglePlacement}
          aria-expanded={placementOpen}
          aria-haspopup="true"
        >
          表示形式
        </button>
        <button type="button" className="rounded px-1.5 py-0.5 text-xs hover:bg-black/10" onClick={onToggleEditing}>
          {editing ? '表示' : '編集'}
        </button>
        <label className="inline-flex items-center gap-1 text-xs">
          <span className="sr-only">色</span>
          <select
            aria-label="付箋の色"
            value={color}
            onChange={(event) => {
              onChangeColor(event.target.value as NoteColor)
            }}
            className="max-w-[4.5rem] rounded bg-white/40 px-1 py-0.5"
          >
            {NOTE_COLORS.map((item) => (
              <option key={item} value={item}>
                {COLOR_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
        <span
          className="size-3 rounded-full border border-black/10"
          style={{ backgroundColor: COLOR_HEX[color] }}
          aria-hidden="true"
        />
        <button
          type="button"
          className={`rounded px-1.5 py-0.5 text-xs hover:bg-black/10 ${alwaysOnTop ? 'font-semibold' : ''}`}
          onClick={onToggleAlwaysOnTop}
          aria-pressed={alwaysOnTop}
        >
          {alwaysOnTop ? '最前面' : '通常'}
        </button>
        <button type="button" className="rounded px-1.5 py-0.5 text-xs hover:bg-black/10" onClick={onDelete}>
          削除
        </button>
      </div>
      <div className="app-no-drag flex items-center">
        <button type="button" className="rounded px-2 py-0.5 text-xs hover:bg-black/10" onClick={onMinimize} aria-label="最小化">
          –
        </button>
        <button type="button" className="rounded px-2 py-0.5 text-xs hover:bg-black/10" onClick={onHide} aria-label="閉じる">
          ×
        </button>
      </div>
    </header>
  )
}
