export interface TabOverflowState {
  start: number
  visibleCount: number
  canGoLeft: boolean
  canGoRight: boolean
}

export function countVisibleFromStart(
  widths: readonly number[],
  start: number,
  availablePx: number,
  gapPx: number
): number {
  if (widths.length === 0) {
    return 0
  }
  const clampedStart = Math.min(Math.max(0, start), widths.length - 1)
  let used = 0
  let count = 0
  for (let index = clampedStart; index < widths.length; index += 1) {
    const width = widths[index]
    if (width === undefined) {
      break
    }
    const nextUsed = count === 0 ? width : used + gapPx + width
    if (count > 0 && nextUsed > availablePx + 0.5) {
      break
    }
    used = nextUsed
    count += 1
  }
  return Math.max(1, count)
}

export function tabOverflowState(total: number, start: number, visibleCount: number): TabOverflowState {
  const visible = Math.max(1, Math.min(visibleCount, Math.max(1, total)))
  const maxStart = Math.max(0, total - visible)
  const clampedStart = Math.min(Math.max(0, start), maxStart)
  return {
    start: clampedStart,
    visibleCount: visible,
    canGoLeft: clampedStart > 0,
    canGoRight: clampedStart < maxStart
  }
}

export function shiftTabStart(start: number, delta: number, total: number, visibleCount: number): number {
  return tabOverflowState(total, start + delta, visibleCount).start
}

export function revealTabIndex(activeIndex: number, start: number, visibleCount: number, total: number): number {
  if (activeIndex < 0) {
    return tabOverflowState(total, start, visibleCount).start
  }
  if (activeIndex < start) {
    return tabOverflowState(total, activeIndex, visibleCount).start
  }
  if (activeIndex >= start + visibleCount) {
    return tabOverflowState(total, activeIndex - visibleCount + 1, visibleCount).start
  }
  return tabOverflowState(total, start, visibleCount).start
}

export function trackOffsetPx(widths: readonly number[], start: number, gapPx: number): number {
  let offset = 0
  const limit = Math.min(Math.max(0, start), widths.length)
  for (let index = 0; index < limit; index += 1) {
    offset += (widths[index] ?? 0) + gapPx
  }
  return offset
}

export function tabsOverflowRow(widths: readonly number[], rowWidth: number, gapPx: number): boolean {
  if (widths.length === 0 || rowWidth <= 0) {
    return false
  }
  return countVisibleFromStart(widths, 0, rowWidth, gapPx) < widths.length
}

export function tabViewportPx(rowWidth: number, overflows: boolean, controlSlotPx: number): number {
  if (rowWidth <= 0) {
    return 0
  }
  return overflows ? Math.max(0, rowWidth - controlSlotPx) : rowWidth
}

export function wheelTabDelta(deltaX: number, deltaY: number): number {
  const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY
  if (delta === 0) {
    return 0
  }
  return delta > 0 ? 1 : -1
}
