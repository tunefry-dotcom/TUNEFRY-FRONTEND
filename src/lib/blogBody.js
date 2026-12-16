// Tunefry Daily body format: plain text with a small markdown subset.
//   ## Heading          -> <h2>   (### -> <h3>; a lone # is demoted to <h2>: the title is the only H1)
//   - item / * item     -> <ul>
//   1. item             -> <ol>
//   | A | B |  + |---|  -> <table> with a header row
//   **bold**            -> <strong>
// Blank lines separate paragraphs, so every post written before this format
// still renders exactly as it did. Parsed into data (never HTML strings), so
// rendering needs no dangerouslySetInnerHTML and is safe for server rendering.

const HEADING_RE = /^\s*(#{1,3})\s+(.+?)\s*#*\s*$/
const UL_RE = /^\s*[-*•]\s+(.+)$/
const OL_RE = /^\s*\d+[.)]\s+(.+)$/
const TABLE_ROW_RE = /^\s*\|.*\|\s*$/
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/

export function headingId(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\*\*/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())
}

// "a **b** c" -> ['a ', { bold: 'b' }, ' c']
export function parseInline(text) {
  const out = []
  const re = /\*\*(.+?)\*\*/g
  let last = 0
  let m
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push({ bold: m[1] })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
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
    const base = headingId(t) || 'section'
    const n = usedIds.get(base) || 0
    usedIds.set(base, n + 1)
    return n ? `${base}-${n + 1}` : base
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    if (!line.trim()) { flushPara(); continue }

    const h = line.match(HEADING_RE)
    if (h) {
      flushPara()
      const level = h[1].length === 3 ? 'h3' : 'h2'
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
  return blocks.filter((b) => b.type === 'h2').map((b) => ({ id: b.id, text: b.text.replace(/\*\*/g, '') }))
}
