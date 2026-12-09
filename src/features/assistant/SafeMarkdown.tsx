import type { ReactNode } from 'react'

function renderInlineFormatting(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|_[^_]+_)/g)
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--is-text)]">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-[12px] text-brand-navy dark:bg-white/10 dark:text-brand-cyan"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic opacity-90">
          {part.slice(1, -1)}
        </em>
      )
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
      return (
        <em key={idx} className="italic opacity-85">
          {part.slice(1, -1)}
        </em>
      )
    }
    return part
  })
}

/**
 * XSS-safe Markdown renderer built strictly from React JSX nodes (no dangerouslySetInnerHTML).
 * Supports headings, bullet/numbered lists, bold, italic, and inline code spans.
 */
export function SafeMarkdown({ content, className }: { content: string; className?: string }) {
  const lines = content.split(/\r?\n/)
  const blocks: ReactNode[] = []
  let listItems: Array<{ ordered: boolean; text: string }> = []

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return
    const isOrdered = listItems[0].ordered
    const Tag = isOrdered ? 'ol' : 'ul'
    blocks.push(
      <Tag
        key={keyPrefix}
        className={`space-y-1 pl-5 text-sm leading-relaxed ${
          isOrdered ? 'list-decimal' : 'list-disc'
        }`}
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineFormatting(item.text)}</li>
        ))}
      </Tag>,
    )
    listItems = []
  }

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim()
    if (!trimmed || /^[-*•]$/.test(trimmed)) {
      if (!trimmed) flushList(`list-empty-${index}`)
      return
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/)
    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) {
        flushList(`list-switch-${index}`)
      }
      listItems.push({ ordered: false, text: bulletMatch[1] })
      return
    }

    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/)
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) {
        flushList(`list-switch-${index}`)
      }
      listItems.push({ ordered: true, text: orderedMatch[1] })
      return
    }

    flushList(`list-before-${index}`)

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3
          key={`h3-${index}`}
          className="pt-1 font-display text-sm font-bold text-[var(--is-text)]"
        >
          {renderInlineFormatting(trimmed.slice(4))}
        </h3>,
      )
      return
    }

    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2
          key={`h2-${index}`}
          className="pt-1 font-display text-base font-bold text-[var(--is-text)]"
        >
          {renderInlineFormatting(trimmed.slice(3))}
        </h2>,
      )
      return
    }

    blocks.push(
      <p key={`p-${index}`} className="text-sm leading-relaxed">
        {renderInlineFormatting(trimmed)}
      </p>,
    )
  })

  flushList('list-end')

  return <div className={className ?? 'space-y-2'}>{blocks}</div>
}
