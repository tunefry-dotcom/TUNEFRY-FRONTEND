import { Fragment, useMemo } from 'react'
import { parseBlogBody, parseInline, inlineImageIndex } from '../../lib/blogBody'

function Inline({ text }) {
  return parseInline(text).map((part, i) =>
    typeof part === 'string' ? <Fragment key={i}>{part}</Fragment> : <strong key={i}>{part.bold}</strong>
  )
}

function Block({ block }) {
  switch (block.type) {
    case 'h2':
      return <h2 id={block.id}><Inline text={block.text} /></h2>
    case 'h3':
      return <h3 id={block.id}><Inline text={block.text} /></h3>
    case 'ul':
      return <ul>{block.items.map((it, i) => <li key={i}><Inline text={it} /></li>)}</ul>
    case 'ol':
      return <ol>{block.items.map((it, i) => <li key={i}><Inline text={it} /></li>)}</ol>
    case 'table':
      return (
        <div className="prose-table-wrap" role="region" aria-label="Comparison table" tabIndex={0}>
          <table className="prose-table">
            <thead>
              <tr>{block.head.map((c, i) => <th key={i} scope="col"><Inline text={c} /></th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((c, i) => (i === 0
                    ? <th key={i} scope="row"><Inline text={c} /></th>
                    : <td key={i}><Inline text={c} /></td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    default:
      return <p><Inline text={block.text} /></p>
  }
}

// `inlineImage` (optional node) is placed before the second H2, or mid-article.
export default function BlogBody({ text, inlineImage = null }) {
  const blocks = useMemo(() => parseBlogBody(text), [text])
  const imageAt = inlineImage ? inlineImageIndex(blocks) : -1
  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={i}>
          {i === imageAt && inlineImage}
          <Block block={b} />
        </Fragment>
      ))}
      {inlineImage && imageAt >= blocks.length && inlineImage}
    </>
  )
}
