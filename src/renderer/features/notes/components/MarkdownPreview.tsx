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
  }
}

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  if (content.trim().length === 0) {
    return <p className="text-sm text-black/40">本文はまだありません。編集に切り替えて書き始めてください。</p>
  }

  return (
    <div className="markdown-body text-sm text-black/85">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  )
}
