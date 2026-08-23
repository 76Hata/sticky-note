export interface AuthorLink {
  id: 'github' | 'zenn' | 'qiita'
  label: string
  href: string
}

export const AUTHOR_NAME = '76Hata'
export const AUTHOR_CREDIT = `Created by ${AUTHOR_NAME}`

export const AUTHOR_LINKS: readonly AuthorLink[] = [
  { id: 'github', label: 'GitHub', href: 'https://github.com/76Hata' },
  { id: 'zenn', label: 'Zenn', href: 'https://zenn.dev/76hata' },
  { id: 'qiita', label: 'Qiita', href: 'https://qiita.com/76Hata' }
]

export function resolvedSafeHttpUrl(url: string): string | null {
  if (!URL.canParse(url)) {
    return null
  }
  const parsed = new URL(url)
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null
  }
  if (parsed.username || parsed.password) {
    return null
  }
  return parsed.href
}

export function isAllowedAuthorUrl(url: string): boolean {
  const resolved = resolvedSafeHttpUrl(url)
  if (!resolved) {
    return false
  }
  const parsed = new URL(resolved)
  if (parsed.protocol !== 'https:') {
    return false
  }
  const normalized = parsed.href.endsWith('/') ? parsed.href : `${parsed.href}/`
  return AUTHOR_LINKS.some((link) => {
    const allowed = link.href.endsWith('/') ? link.href : `${link.href}/`
    return allowed === normalized
  })
}

export function resolvedAuthorUrl(url: string): string | null {
  const resolved = resolvedSafeHttpUrl(url)
  if (!resolved || !isAllowedAuthorUrl(resolved)) {
    return null
  }
  return resolved
}
