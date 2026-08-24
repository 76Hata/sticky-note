import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import type { PluggableList, Plugin } from 'unified'

interface MicromarkData {
  micromarkExtensions?: Array<{ disable?: { null?: string[] } }>
}

/**
 * CommonMark treats a line of --- under text as a heading.
 * Sticky notes almost always mean a horizontal rule, so setext headings are off.
 */
export const remarkDisableSetext: Plugin = function remarkDisableSetext() {
  const data = this.data() as MicromarkData
  const extensions = data.micromarkExtensions ?? []
  extensions.push({ disable: { null: ['setextUnderline'] } })
  data.micromarkExtensions = extensions
}

export const markdownRemarkPlugins: PluggableList = [remarkDisableSetext, remarkGfm, remarkBreaks]
