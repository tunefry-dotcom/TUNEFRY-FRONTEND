import { Fragment, useMemo } from 'react'
import { parseBlogBody, parseInline, inlineImageIndex } from '../../lib/blogBody'
import { API_BASE } from '../../lib/config.js'

function renderNodes(nodes) {
  return nodes.map((n, i) => {
    if (typeof n === 'string') return <Fragment key={i}>{n}</Fragment>
    if (n.bold) return <strong key={i}>{renderNodes(n.bold)}</strong>
    if (n.italic) return <em key={i}>{renderNodes(n.italic)}</em>
    if (n.link) {
      const { href, external, nofollow } = n.link
      const rel = external ? `noopener noreferrer${nofollow ? ' nofollow' : ''}` : undefined
      return <a key={i} href={href} target={external ? '_blank' : undefined} rel={rel}>{renderNodes(n.children)}</a>
    }
    return <u key={i}>{renderNodes(n.underline)}</u>
  })
}

function Inline({ text }) {
  return renderNodes(parseInline(text))
}

function Block({ block }) {
  switch (block.type) {
    case 'h2':
      return <h2 id={block.id}><Inline text={block.text} /></h2>
    case 'h3':
      return <h3 id={block.id}><Inline text={block.text} /></h3>
    case 'h4':
      return <h4 id={block.id}><Inline text={block.text} /></h4>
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

// `imageKeys` are the images the body may place with ![alt](key).
// `inlineImage` (optional node) is the automatic placement, before the second H2
// or mid-article, used only when the body places no image itself.
export default function BlogBody({ text, imageKeys = [], inlineImage: automatic = null }) {
  const blocks = useMemo(() => parseBlogBody(text), [text])
  const placed = blocks.some((b) => b.type === 'img' && imageKeys.includes(b.key))
  const inlineImage = placed ? null : automatic
  const imageAt = inlineImage ? inlineImageIndex(blocks) : -1
  return (
    <>
      {blocks.map((b, i) => (
        <Fragment key={i}>
          {i === imageAt && inlineImage}
          {b.type !== 'img' ? <Block block={b} /> : imageKeys.includes(b.key) && (
            <figure className="art-inline-figure">
              <img src={`${API_BASE}/blog/assets/${b.key}`} alt={b.alt} loading="lazy" decoding="async" width="1200" height="675" />
            </figure>
          )}
        </Fragment>
      ))}
      {inlineImage && imageAt >= blocks.length && inlineImage}
    </>
  )
}
