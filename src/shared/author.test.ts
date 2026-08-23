import { describe, expect, it } from 'vitest'
import { AUTHOR_LINKS, isAllowedAuthorUrl, resolvedAuthorUrl, resolvedSafeHttpUrl } from './author'

describe('isAllowedAuthorUrl', () => {
  it('allows the published author links', () => {
    for (const link of AUTHOR_LINKS) {
      expect(isAllowedAuthorUrl(link.href)).toBe(true)
    }
  })

  it('rejects other https destinations', () => {
    expect(isAllowedAuthorUrl('https://example.com/')).toBe(false)
  })

  it('rejects non-https schemes', () => {
    expect(isAllowedAuthorUrl('javascript:alert(1)')).toBe(false)
  })
})

describe('resolvedSafeHttpUrl', () => {
  it('returns a normalized http(s) href', () => {
    expect(resolvedSafeHttpUrl('https://example.com/path')).toBe('https://example.com/path')
  })

  it('rejects credentials and non-http schemes', () => {
    expect(resolvedSafeHttpUrl('https://user:pass@example.com/')).toBeNull()
    expect(resolvedSafeHttpUrl('file:///C:/secret.txt')).toBeNull()
  })
})

describe('resolvedAuthorUrl', () => {
  it('returns the parsed href for an allowlisted profile', () => {
    expect(resolvedAuthorUrl('https://github.com/76Hata')).toBe('https://github.com/76Hata')
  })
})
