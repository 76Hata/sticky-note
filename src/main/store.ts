import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { app } from 'electron'
import { parseAppState } from '../shared/schema'
import { createEmptyState, type AppState } from '../shared/types'

function statePath(): string {
  return join(app.getPath('userData'), 'sticky-state.json')
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await readFile(statePath(), 'utf8')
    return parseAppState(JSON.parse(raw) as unknown)
  } catch {
    return createEmptyState()
  }
}

export async function saveState(state: AppState): Promise<void> {
  const filePath = statePath()
  await mkdir(dirname(filePath), { recursive: true })
  await writeFile(filePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
}
