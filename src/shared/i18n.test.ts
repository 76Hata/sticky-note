import { describe, expect, it } from 'vitest'
import { detectLocale, formatMessage, t, untitledLabel } from './i18n'

describe('detectLocale', () => {
  it('maps Japanese OS locales to ja', () => {
    expect(detectLocale('ja')).toBe('ja')
    expect(detectLocale('ja-JP')).toBe('ja')
  })

  it('maps other OS locales to en', () => {
    expect(detectLocale('en-US')).toBe('en')
    expect(detectLocale('fr-FR')).toBe('en')
  })
})

describe('t', () => {
  it('returns the string for the selected language', () => {
    expect(t('ja', 'menuClose')).toBe('閉じる')
    expect(t('en', 'menuClose')).toBe('Close')
  })
})

describe('untitledLabel', () => {
  it('falls back to the localized untitled label', () => {
    expect(untitledLabel('en', '  ')).toBe('Untitled')
    expect(untitledLabel('ja', 'メモ')).toBe('メモ')
  })
})

describe('formatMessage', () => {
  it('replaces named placeholders', () => {
    expect(formatMessage('{title} ({count})', { title: 'Note', count: 2 })).toBe('Note (2)')
  })
})
