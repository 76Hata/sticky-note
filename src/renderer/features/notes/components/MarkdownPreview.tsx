import type { Components } from 'react-markdown'
import ReactMarkdown from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import { MermaidBlock } from './MermaidBlock'

interface MarkdownPreviewProps {
  content: string
}

const components: Components = {
  code({ className, children }) {
    const text = String(children).replace(/\n$/, '')
    const language = /language-([a-z0-9]+)/i.exec(className ?? '')?.[1]
    if (language === 'mermaid') {
      return <MermaidBlock chart={text} />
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

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  if (content.trim().length === 0) {
    return <p className="text-sm text-black/40">クリックして書き始める。ドラッグで移動できます。</p>
  }

  return (
    <div className="markdown-body text-sm text-black/85">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
