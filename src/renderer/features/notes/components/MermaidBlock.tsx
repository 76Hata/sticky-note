import { t, type Locale } from '@shared/i18n'
import mermaid from 'mermaid'
import { useEffect, useId, useState } from 'react'

mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'strict',
  theme: 'neutral',
  fontFamily: 'Segoe UI, Yu Gothic UI, sans-serif'
})

interface MermaidBlockProps {
  locale: Locale
  chart: string
}

export function MermaidBlock({ locale, chart }: MermaidBlockProps) {
  const reactId = useId().replace(/:/g, '')
  const [svg, setSvg] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const renderId = `mermaid-${reactId}`
    mermaid
      .render(renderId, chart.trim())
      .then((result) => {
        if (!cancelled) {
          setSvg(result.svg)
          setError(null)
        }
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          const message = caught instanceof Error ? caught.message : t(locale, 'mermaidError')
          setError(message)
          setSvg('')
        }
      })
    return () => {
      cancelled = true
    }
  }, [chart, locale, reactId])

  if (error) {
    return (
      <pre className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-800" role="alert">
        {t(locale, 'mermaidSyntaxError')}: {error}
      </pre>
    )
  }

  if (!svg) {
    return <p className="text-xs text-black/50">{t(locale, 'drawingChart')}</p>
  }

  return <div className="my-2 overflow-x-auto" dangerouslySetInnerHTML={{ __html: svg }} />
}
