import type { NoteWindowState } from '@shared/types'
import { untitledLabel } from '@/lib/labels'

interface DisplayModeMenuProps {
  currentWindow: NoteWindowState
  isStandalone: boolean
  attachTargets: Array<{ id: string; title: string; noteCount: number }>
  onDetach: () => void
  onAttach: (targetWindowId: string) => void
}

export function DisplayModeMenu({
  currentWindow,
  isStandalone,
  attachTargets,
  onDetach,
  onAttach
}: DisplayModeMenuProps) {
  return (
    <div className="absolute right-2 top-9 z-20 w-60 rounded-lg bg-white p-2 text-xs text-neutral-800 shadow-lg">
      <p className="px-1 pb-1 text-[11px] text-neutral-500">
        いま: {isStandalone ? '独立ウィンドウ' : `タブ（${currentWindow.noteIds.length}）`}
      </p>
      <button
        type="button"
        className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-neutral-100 disabled:text-neutral-400"
        disabled={isStandalone}
        onClick={onDetach}
      >
        独立ウィンドウにする
      </button>
      <p className="mt-1 px-1 text-[11px] text-neutral-500">既存ウィンドウのタブにする</p>
      {attachTargets.length === 0 ? (
        <p className="px-2 py-1 text-neutral-400">追加できるウィンドウがありません</p>
      ) : (
        attachTargets.map((target) => (
          <button
            key={target.id}
            type="button"
            className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-neutral-100"
            onClick={() => {
              onAttach(target.id)
            }}
          >
            {untitledLabel(target.title)}（{target.noteCount}）
          </button>
        ))
      )}
    </div>
  )
}
