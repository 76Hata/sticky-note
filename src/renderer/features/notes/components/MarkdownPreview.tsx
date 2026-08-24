import { t, type Locale } from '@shared/i18n'
import { markdownRemarkPlugins } from '@shared/markdown'
import type { Components } from 'react-markdown'
import { lazy, Suspense } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'

const MermaidBlock = lazy(async () => {
  const module = await import('./MermaidBlock')
  return { default: module.MermaidBlock }
})

interface MarkdownPreviewProps {
  locale: Locale
  content: string
}

function markdownComponents(locale: Locale): Components {
  return {
    code({ className, children }) {
      const text = String(children).replace(/\n$/, '')
      const language = /language-([a-z0-9]+)/i.exec(className ?? '')?.[1]
      if (language === 'mermaid') {
        return (
          <Suspense fallback={<p className="text-xs text-black/50">{t(locale, 'drawingChart')}</p>}>
            <MermaidBlock locale={locale} chart={text} />
          </Suspense>
        )
      }
      return <code className={className}>{text}</code>
    },
    a({ href, children }) {
      return (
        <a
          href={href}
          onClick={(event) => {
            event.preventDefault()
            if (href) {
              void window.sticky.openHttp(href)
            }
          }}
        >
          {children}
        </a>
      )
    }
  }
}

export function MarkdownPreview({ locale, content }: MarkdownPreviewProps) {
  if (content.trim().length === 0) {
    return <p className="text-sm text-black/40">{t(locale, 'emptyPreview')}</p>
  }

  return (
    <div className="markdown-body text-sm text-black/85">
      <ReactMarkdown
        remarkPlugins={[...markdownRemarkPlugins]}
        rehypePlugins={[rehypeSanitize]}
        components={markdownComponents(locale)}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
