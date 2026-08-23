import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import { detectLocale } from '../shared/i18n'
import { parseAppState } from '../shared/schema'
import { createEmptyState, type AppState } from '../shared/types'

export function statePath(): string {
  return join(app.getPath('userData'), 'sticky-state.json')
}

export function loadState(): AppState {
  try {
    const raw = readFileSync(statePath(), 'utf8')
    const parsed = parseAppState(JSON.parse(raw) as unknown)
    return parsed
  } catch {
    return {
      ...createEmptyState(),
      settings: {
        defaultPlacement: 'new-window',
        locale: detectLocale(app.getLocale())
      }
    }
  }
}

export function saveState(state: AppState): void {
  const filePath = statePath()
  mkdirSync(dirname(filePath), { recursive: true })
  writeFileSync(filePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
}
