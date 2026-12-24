// Tunefry Daily body format: plain text with a small markdown subset.
//   ## Heading          -> <h2>   (### -> <h3>, #### -> <h4>; a lone # is demoted to <h2>: the title is the only H1)
//   - item / * item     -> <ul>
//   1. item             -> <ol>
//   | A | B |  + |---|  -> <table> with a header row
//   **bold**            -> <strong>   (also <b>, <strong>)
//   *italic*            -> <em>       (also <i>, <em>; _underscores_ are NOT italic: snake_case)
//   <u>underline</u>    -> <u>
//   [text](url)         -> <a>        (add "nofollow" after the url; also <a href="">)
//   ![alt](blog/key)    -> <figure>   (own line; only the post's extra images render)
// Those tags are the only HTML understood; any other markup is shown as text.
// There is no escape character. service.plain_text() in the backend strips the
// same syntax for excerpts: change both together.
// Blank lines separate paragraphs, so every post written before this format
// still renders exactly as it did. Parsed into data (never HTML strings), so
// rendering needs no dangerouslySetInnerHTML and is safe for server rendering.

import { isExternalUrl, safeHref } from './blogLinks.js'

const HEADING_RE = /^\s*(#{1,4})\s+(.+?)\s*#*\s*$/
const UL_RE = /^\s*[-*•]\s+(.+)$/
const OL_RE = /^\s*\d+[.)]\s+(.+)$/
export const IMAGE_RE = /^\s*!\[([^\]]*)\]\((blog\/[\w./-]+)\)\s*$/
export const TABLE_ROW_RE = /^\s*\|.*\|\s*$/
export const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/

export function headingId(text) {
  return String(text || '')
    .replace(/\*\*/g, '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
}

// Each rule: a pattern and how its match becomes a node. `lead` marks a
// captured character that precedes the delimiter and stays ordinary text
// (used instead of lookbehind, which older iOS Safari cannot even parse).
function linkNode(source, url, nofollow, label) {
  const href = safeHref(url)
  if (!href) return source
  const external = isExternalUrl(href)
  return { link: { href, external, nofollow: external && nofollow }, children: parseInline(label) }
}

const INLINE_RULES = [
  {
    re: /\[([^[\]\n]+)\]\(((?:[^()\s]|\([^()\s]*\))+)(\s+"nofollow")?\)/,
    node: (m) => linkNode(m[0], m[2], !!m[3], m[1]),
  },
  {
    re: /<a\s+href="([^"\n]*)"([^<>]*)>(.+?)<\/a>/i,
    node: (m) => linkNode(m[0], m[1], /nofollow/i.test(m[2]), m[3]),
  },
  { re: /\*\*(.+?)\*\*(?!\*)/, node: (m) => ({ bold: parseInline(m[1]) }) },
  { re: /<(strong|b)>(.+?)<\/\1>/i, node: (m) => ({ bold: parseInline(m[2]) }) },
  { re: /<(em|i)>(.+?)<\/\1>/i, node: (m) => ({ italic: parseInline(m[2]) }) },
  { re: /<u>(.+?)<\/u>/i, node: (m) => ({ underline: parseInline(m[1]) }) },
  {
    re: /(^|[^\w*])\*((?:\*\*[^*\n]+\*\*|[^*\s])(?:(?:\*\*[^*\n]+\*\*|[^*\n])*?(?:\*\*[^*\n]+\*\*|[^*\s]))?)\*(?![\w*])/,
    lead: true,
    node: (m) => ({ italic: parseInline(m[2]) }),
  },
]

// "a **b** c" -> ['a ', { bold: ['b'] }, ' c']. Nodes nest.
export function parseInline(text) {
  if (!text) return []
  let best = null
  for (const rule of INLINE_RULES) {
    const m = rule.re.exec(text)
    if (!m) continue
    const at = m.index + (rule.lead ? m[1].length : 0)
    if (!best || at < best.at) best = { at, end: m.index + m[0].length, rule, m }
  }
  if (!best) return [text]
  return [
    ...(best.at > 0 ? [text.slice(0, best.at)] : []),
    best.rule.node(best.m),
    ...parseInline(text.slice(best.end)),
  ]
}

// The words of a piece of body text with all inline syntax removed.
export function plainInline(text) {
  const walk = (nodes) => nodes.map((n) => (
    typeof n === 'string' ? n : walk(n.bold || n.italic || n.underline || n.children || [])
  )).join('')
  return walk(parseInline(text))
}

export function parseBlogBody(text) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  const usedIds = new Map()
  let para = []

  const flushPara = () => {
    const joined = para.join('\n').trim()
    if (joined) blocks.push({ type: 'p', text: joined })
    para = []
  }

  const uniqueId = (t) => {
    const base = headingId(plainInline(t)) || 'section'
    const n = usedIds.get(base) || 0
    usedIds.set(base, n + 1)
    return n ? `${base}-${n + 1}` : base
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (!line.trim()) { flushPara(); continue }

    const img = line.match(IMAGE_RE)
    if (img) {
      flushPara()
      blocks.push({ type: 'img', alt: img[1].trim(), key: img[2] })
      continue
    }

    const h = line.match(HEADING_RE)
    if (h) {
      flushPara()
      const level = `h${Math.max(2, h[1].length)}`
      blocks.push({ type: level, text: h[2], id: uniqueId(h[2]) })
      continue
    }

    if (TABLE_ROW_RE.test(line) && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
      flushPara()
      const head = splitRow(line)
      const rows = []
      i += 2
      while (i < lines.length && TABLE_ROW_RE.test(lines[i])) {
        const cells = splitRow(lines[i])
        rows.push(head.map((_, c) => cells[c] ?? ''))
        i++
      }
      i--
      blocks.push({ type: 'table', head, rows })
      continue
    }

    const ul = line.match(UL_RE)
    const ol = !ul && line.match(OL_RE)
    if (ul || ol) {
      flushPara()
      const type = ul ? 'ul' : 'ol'
      const re = ul ? UL_RE : OL_RE
      const items = []
      while (i < lines.length) {
        const m = lines[i].match(re)
        if (!m) break
        items.push(m[1].trim())
        i++
      }
      i--
      blocks.push({ type, items })
      continue
    }

    para.push(line)
  }
  flushPara()
  return blocks
}

// Where a second, inline image goes: before the second H2, else mid-article.
export function inlineImageIndex(blocks) {
  const h2s = blocks.reduce((acc, b, i) => (b.type === 'h2' ? [...acc, i] : acc), [])
  if (h2s.length >= 2) return h2s[1]
  return Math.max(1, Math.ceil(blocks.length / 2))
}

export function blogHeadings(blocks) {
  return blocks.filter((b) => b.type === 'h2').map((b) => ({ id: b.id, text: plainInline(b.text) }))
}
