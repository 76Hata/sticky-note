import { describe, expect, it } from 'vitest'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { markdownRemarkPlugins } from './markdown'

interface MdastNode {
  type: string
  children?: MdastNode[]
}

function collectTypes(node: MdastNode, types: string[] = []): string[] {
  types.push(node.type)
  for (const child of node.children ?? []) {
    collectTypes(child, types)
  }
  return types
}

function parseWithPlugins(source: string): MdastNode {
  const processor = unified().use(remarkParse).use(markdownRemarkPlugins)
  return processor.runSync(processor.parse(source)) as MdastNode
}

describe('markdownRemarkPlugins', () => {
  it('turns a single newline into a hard break', () => {
    const types = collectTypes(parseWithPlugins('一行目\n二行目'))
    expect(types).toContain('break')
  })

  it('does not insert a break into a fenced code block', () => {
    const tree = parseWithPlugins('```\nkeep\nnewlines\n```')
    const code = tree.children?.find((node) => node.type === 'code')
    expect(code).toBeDefined()
    expect(collectTypes(code ?? { type: 'missing' })).not.toContain('break')
  })

  it('treats --- after a paragraph as a rule, not a heading', () => {
    const types = collectTypes(parseWithPlugins('はありません。\n---\n俺は人付き合いが苦手で、'))
    expect(types).toContain('thematicBreak')
    expect(types).not.toContain('heading')
  })

  it('does not turn a full-width space before --- into a heading', () => {
    const types = collectTypes(parseWithPlugins('はありません。\n　\n---\n次の行'))
    expect(types).toContain('thematicBreak')
    expect(types).not.toContain('heading')
  })
})
