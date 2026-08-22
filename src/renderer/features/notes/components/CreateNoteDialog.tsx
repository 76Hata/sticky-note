import { COLOR_HEX, NOTE_COLORS, type NoteColor, type PlacementMode } from '@shared/types'
import { COLOR_LABELS, PLACEMENT_LABELS, untitledLabel } from '@/lib/labels'

interface ExistingWindowOption {
  id: string
  title: string
  noteCount: number
}

interface CreateNoteDialogProps {
  open: boolean
  defaultPlacement: PlacementMode
  defaultTargetWindowId: string | undefined
  existingWindows: ExistingWindowOption[]
  onClose: () => void
  onSubmit: (input: { title: string; color: NoteColor; placement: PlacementMode; targetWindowId?: string }) => void
}

export function CreateNoteDialog({
  open,
  defaultPlacement,
  defaultTargetWindowId,
  existingWindows,
  onClose,
  onSubmit
}: CreateNoteDialogProps) {
  if (!open) {
    return null
  }

  const canUseTab = existingWindows.length > 0
  const initialPlacement: PlacementMode = defaultPlacement === 'existing-tab' && canUseTab ? 'existing-tab' : 'new-window'
  const initialTarget = defaultTargetWindowId ?? existingWindows[0]?.id

  return (
    <div className="app-no-drag absolute inset-0 z-30 flex items-center justify-center bg-black/25 p-4">
      <form
        className="w-full max-w-[300px] rounded-xl bg-white p-4 text-sm text-neutral-800 shadow-xl"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const title = String(data.get('title') ?? '')
          const color = String(data.get('color') ?? 'yellow') as NoteColor
          const placement = String(data.get('placement') ?? 'new-window') as PlacementMode
          const targetWindowId = String(data.get('targetWindowId') ?? '')
          if (placement === 'existing-tab') {
            onSubmit({ title, color, placement, targetWindowId })
            return
          }
          onSubmit({ title, color, placement })
        }}
      >
        <h2 className="mb-3 text-base font-semibold">新しい付箋</h2>
        <label className="mb-1 block text-xs text-neutral-500" htmlFor="new-note-title">
          タイトル
        </label>
        <input
          id="new-note-title"
          name="title"
          className="mb-3 w-full rounded-md border border-neutral-200 px-2 py-1.5"
          placeholder="任意"
        />

        <fieldset className="mb-3">
          <legend className="mb-1 text-xs text-neutral-500">色</legend>
          <div className="flex flex-wrap gap-1.5">
            {NOTE_COLORS.map((color, index) => (
              <label key={color} className="inline-flex items-center gap-1">
                <input type="radio" name="color" value={color} defaultChecked={index === 0} />
                <span
                  className="inline-block size-4 rounded-full border border-black/10"
                  style={{ backgroundColor: COLOR_HEX[color] }}
                  title={COLOR_LABELS[color]}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mb-3">
          <legend className="mb-1 text-xs text-neutral-500">表示形式</legend>
          <label className="mb-1 flex items-center gap-2">
            <input type="radio" name="placement" value="new-window" defaultChecked={initialPlacement === 'new-window'} />
            {PLACEMENT_LABELS['new-window']}
          </label>
          <label className={`flex items-center gap-2 ${canUseTab ? '' : 'opacity-50'}`}>
            <input
              type="radio"
              name="placement"
              value="existing-tab"
              defaultChecked={initialPlacement === 'existing-tab'}
              disabled={!canUseTab}
            />
            {PLACEMENT_LABELS['existing-tab']}
          </label>
          {!canUseTab ? (
            <p className="mt-1 text-xs text-neutral-500">追加先のウィンドウがまだありません。</p>
          ) : (
            <>
              <label className="mt-2 mb-1 block text-xs text-neutral-500" htmlFor="target-window">
                追加先
              </label>
              <select
                id="target-window"
                name="targetWindowId"
                defaultValue={initialTarget}
                className="w-full rounded-md border border-neutral-200 px-2 py-1.5"
              >
                {existingWindows.map((window) => (
                  <option key={window.id} value={window.id}>
                    {untitledLabel(window.title)}（{window.noteCount}）
                  </option>
                ))}
              </select>
            </>
          )}
        </fieldset>

        <div className="flex justify-end gap-2">
          <button type="button" className="rounded-md px-3 py-1.5 text-neutral-600 hover:bg-neutral-100" onClick={onClose}>
            キャンセル
          </button>
          <button type="submit" className="rounded-md bg-neutral-900 px-3 py-1.5 text-white hover:bg-neutral-700">
            作成
          </button>
        </div>
      </form>
    </div>
  )
}
