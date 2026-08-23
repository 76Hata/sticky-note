import { describe, expect, it } from 'vitest'
import { parseAppState } from './schema'

describe('parseAppState', () => {
  it('defaults missing locale to ja without dropping other settings', () => {
    const parsed = parseAppState({
      notes: [],
      windows: [],
      settings: { defaultPlacement: 'existing-tab' }
    })

    expect(parsed.settings.defaultPlacement).toBe('existing-tab')
    expect(parsed.settings.locale).toBe('ja')
  })

  it('falls back unknown locale without discarding notes', () => {
    const parsed = parseAppState({
      notes: [
        {
          id: 'n1',
          title: 'keep',
          content: '',
          color: 'yellow',
          createdAt: 1,
          updatedAt: 1
        }
      ],
      windows: [
        {
          id: 'w1',
          noteIds: ['n1'],
          activeNoteId: 'n1',
          bounds: { x: 1, y: 1, width: 360, height: 440 },
          alwaysOnTop: true,
          visible: true
        }
      ],
      settings: { defaultPlacement: 'new-window', locale: 'fr' }
    })

    expect(parsed.notes).toHaveLength(1)
    expect(parsed.settings.locale).toBe('ja')
  })

  it('keeps an explicit English locale', () => {
    const parsed = parseAppState({
      notes: [],
      windows: [],
      settings: { defaultPlacement: 'new-window', locale: 'en' }
    })

    expect(parsed.settings.locale).toBe('en')
  })
})
