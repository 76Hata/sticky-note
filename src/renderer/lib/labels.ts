import type { NoteColor, PlacementMode } from '@shared/types'

export const COLOR_LABELS: Record<NoteColor, string> = {
  yellow: '黄',
  pink: '桃',
  blue: '青',
  green: '緑',
  purple: '紫',
  orange: '橙'
}

export const PLACEMENT_LABELS: Record<PlacementMode, string> = {
  'new-window': '新しいウィンドウ',
  'existing-tab': '既存ウィンドウのタブ'
}

export function untitledLabel(title: string): string {
  const trimmed = title.trim()
  return trimmed.length > 0 ? trimmed : '無題'
}
