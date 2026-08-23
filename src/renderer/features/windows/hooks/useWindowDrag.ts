import { useRef, type PointerEvent as ReactPointerEvent } from 'react'

const DRAG_THRESHOLD_PX = 4

interface UseWindowDragOptions {
  enabled: boolean
  onClick: () => void
}

export function useWindowDrag({ enabled, onClick }: UseWindowDragOptions) {
  const pointerIdRef = useRef<number | null>(null)
  const originRef = useRef({ x: 0, y: 0 })
  const draggingRef = useRef(false)

  const endDrag = (): void => {
    if (draggingRef.current) {
      window.sticky.dragEnd()
    }
    pointerIdRef.current = null
    draggingRef.current = false
  }

  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) {
        return
      }
      pointerIdRef.current = event.pointerId
      originRef.current = { x: event.clientX, y: event.clientY }
      draggingRef.current = false
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || pointerIdRef.current !== event.pointerId) {
        return
      }
      const dx = event.clientX - originRef.current.x
      const dy = event.clientY - originRef.current.y
      if (!draggingRef.current) {
        if (dx * dx + dy * dy < DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) {
          return
        }
        draggingRef.current = true
        window.sticky.dragStart()
      }
      window.sticky.dragMove()
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled || pointerIdRef.current !== event.pointerId) {
        return
      }
      const wasDragging = draggingRef.current
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      endDrag()
      if (!wasDragging) {
        onClick()
      }
    },
    onPointerCancel: () => {
      endDrag()
    }
  }
}
