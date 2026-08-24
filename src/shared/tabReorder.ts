export function insertIndexFromX(midpoints: readonly number[], pointerX: number): number {
  for (let index = 0; index < midpoints.length; index += 1) {
    const midpoint = midpoints[index]
    if (midpoint !== undefined && pointerX < midpoint) {
      return index
    }
  }
  return midpoints.length
}

export function moveNoteId(noteIds: readonly string[], noteId: string, insertIndex: number): string[] {
  const from = noteIds.indexOf(noteId)
  if (from < 0) {
    return [...noteIds]
  }
  const next = noteIds.filter((id) => id !== noteId)
  const clamped = Math.max(0, Math.min(insertIndex, next.length))
  next.splice(clamped, 0, noteId)
  return next
}

export function tabMidpoints(rects: readonly { left: number; width: number }[]): number[] {
  return rects.map((rect) => rect.left + rect.width / 2)
}
