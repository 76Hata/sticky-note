import { useWindowDrag } from '@/features/windows/hooks/useWindowDrag'

interface DragStripProps {
  onMinimize: () => void
  onClose: () => void
}

export function DragStrip({ onMinimize, onClose }: DragStripProps) {
  const dragHandlers = useWindowDrag({
    enabled: true,
    onClick: () => undefined
  })

  return (
    <div className="flex h-7 shrink-0 items-stretch">
      <div
        className="flex min-w-0 flex-1 cursor-grab items-center justify-center active:cursor-grabbing"
        title="ドラッグして移動"
        {...dragHandlers}
      >
        <span className="h-1 w-12 rounded-full bg-black/25" aria-hidden="true" />
      </div>
      <div className="app-no-drag flex">
        <button
          type="button"
          className="flex w-8 items-center justify-center text-sm leading-none text-black/65 hover:bg-black/10"
          aria-label="最小化"
          title="最小化"
          onClick={onMinimize}
        >
          ‐
        </button>
        <button
          type="button"
          className="flex w-8 items-center justify-center text-base leading-none text-black/65 hover:bg-red-600 hover:text-white"
          aria-label="閉じる"
          title="閉じる"
          onClick={onClose}
        >
          ×
        </button>
      </div>
    </div>
  )
}
