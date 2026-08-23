import { z } from 'zod'
import { NOTE_COLORS, createEmptyState, type AppState } from './types'

const noteColorSchema = z.enum(NOTE_COLORS)

const noteSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  content: z.string(),
  color: noteColorSchema,
  createdAt: z.number().finite(),
  updatedAt: z.number().finite()
})

const boundsSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().positive(),
  height: z.number().positive()
})

const windowSchema = z.object({
  id: z.string().min(1),
  noteIds: z.array(z.string().min(1)).min(1),
  activeNoteId: z.string().min(1),
  bounds: boundsSchema,
  alwaysOnTop: z.boolean(),
  visible: z.boolean()
})

export const appStateSchema = z.object({
  notes: z.array(noteSchema),
  windows: z.array(windowSchema),
  settings: z.object({
    defaultPlacement: z.enum(['new-window', 'existing-tab']),
    locale: z.string().optional()
  })
})

function normalizeLocale(value: string | undefined): AppState['settings']['locale'] {
  return value === 'en' || value === 'ja' ? value : 'ja'
}

export function parseAppState(value: unknown): AppState {
  const parsed = appStateSchema.safeParse(value)
  if (!parsed.success) {
    console.error('sticky-state.json の形式が不正なため読み込みをスキップします', parsed.error.issues)
    return createEmptyState()
  }
  return {
    ...parsed.data,
    settings: {
      defaultPlacement: parsed.data.settings.defaultPlacement,
      locale: normalizeLocale(parsed.data.settings.locale)
    }
  }
}
