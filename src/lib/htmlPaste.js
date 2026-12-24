// Turns pasted rich text (Google Docs, Word, web pages) into the blog's markdown
// subset. Takes an already-parsed DOM node; only text ever reaches the editor.
import { linkMarkdown, safeHref } from './blogLinks.js'
import { tableMarkdown } from './blogEditing.js'

const SKIP = new Set(['script', 'style', 'meta', 'title', 'head', 'img', 'svg', 'template'])
const BLOCK = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'div', 'ul', 'ol', 'li', 'table', 'blockquote', 'section', 'article', 'header', 'footer', 'main', 'pre', 'hr'])

// Only HTML that carries formatting is converted; anything else pastes as usual.
export const hasFormatting = (html) =>
  /<(h[1-6]|ul|ol|table|strong|em|b|i|u)[\s>]|<a\s[^>]*href|font-weight:\s*(bold|[6-9]00)|font-style:\s*italic/i.test(html || '')

const tag = (node) => (node.nodeType === 1 ? node.nodeName.toLowerCase() : '')
const kids = (node) => Array.from(node.childNodes || [])
const styleOf = (node) => node.getAttribute?.('style') || ''
const isBlock = (node) => node.nodeType === 1 && (BLOCK.has(tag(node)) || kids(node).some(isBlock))

// Markers must hug the words, so surrounding spaces stay outside them.
function wrap(text, open, close = open) {
  const [, lead, body, trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)
  if (!body) return text
  return `${lead}${body.split('\n').map((line) => (line.trim() ? `${open}${line.trim()}${close}` : line)).join('\n')}${trail}`
}

function inline(node, ctx) {
  if (node.nodeType === 3) return node.textContent.replace(/\s+/g, ' ')
  const name = tag(node)
  if (!name || SKIP.has(name)) return ''
  if (name === 'br') return '\n'

  const style = styleOf(node)
  const unbolded = /font-weight:\s*(normal|[1-5]00)/i.test(style)
  const bold = !ctx.bold && !unbolded && (name === 'b' || name === 'strong' || /font-weight:\s*(bold|[6-9]00)/i.test(style))
  const italic = !ctx.italic && (name === 'i' || name === 'em' || /font-style:\s*italic/i.test(style))
  const href = name === 'a' && ctx.links ? safeHref(node.getAttribute('href')) : null
  const underline = !ctx.underline && name !== 'a' && !ctx.inLink && (name === 'u' || /text-decoration[^;]*underline/i.test(style))

  const next = {
    ...ctx,
    bold: ctx.bold || bold,
    italic: ctx.italic || italic,
    underline: ctx.underline || underline,
    inLink: ctx.inLink || name === 'a',
  }
  let text = kids(node).map((child) => inline(child, next)).join('')
  if (underline) text = wrap(text, '<u>', '</u>')
  if (italic) text = wrap(text, '*')
  if (bold) text = wrap(text, '**')
  if (href && text.trim()) {
    const [, lead, body, trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)
    text = `${lead}${linkMarkdown(body.replace(/\n/g, ' '), href, /nofollow/i.test(node.getAttribute('rel') || ''))}${trail}`
  }
  return text
}

const tidy = (text) => text.split('\n').map((line) => line.replace(/ {2,}/g, ' ').trim()).join('\n').trim()
const oneLine = (node, ctx) => tidy(kids(node).map((c) => (isBlock(c) ? ` ${oneLine(c, ctx)} ` : inline(c, ctx))).join('')).replace(/\n/g, ' ')

function listLines(list, ctx) {
  const ordered = tag(list) === 'ol'
  const lines = []
  let n = 0
  for (const item of kids(list).filter((c) => c.nodeType === 1)) {
    if (tag(item) === 'ul' || tag(item) === 'ol') { lines.push(...listLines(item, ctx)); continue }
    const nested = kids(item).filter((c) => ['ul', 'ol'].includes(tag(c)))
    const text = oneLine({ childNodes: kids(item).filter((c) => !nested.includes(c)) }, ctx)
    if (text) { n += 1; lines.push(`${ordered ? `${n}.` : '-'} ${text}`) }
    for (const sub of nested) lines.push(...listLines(sub, ctx))
  }
  return lines
}

const rowsOf = (node) => kids(node).flatMap((c) => (tag(c) === 'tr' ? [c] : rowsOf(c)))

function blocks(node, ctx) {
  const out = []
  let run = ''
  const flush = () => { const text = tidy(run); if (text) out.push(text); run = '' }

  for (const child of kids(node)) {
    if (SKIP.has(tag(child))) continue
    if (!isBlock(child)) { run += inline(child, ctx); continue }
    flush()
    const name = tag(child)
    if (/^h[1-6]$/.test(name)) {
      const level = Math.min(Math.max(Number(name[1]), 2), ctx.maxHeading)
      const text = oneLine(child, { ...ctx, bold: true })
      if (text) out.push(`${'#'.repeat(level)} ${text}`)
    } else if (name === 'ul' || name === 'ol') {
      const lines = listLines(child, ctx)
      if (lines.length) out.push(lines.join('\n'))
    } else if (name === 'table') {
      const rows = rowsOf(child).map((tr) => kids(tr).filter((c) => ['td', 'th'].includes(tag(c))).map((c) => oneLine(c, ctx)))
      const width = Math.max(0, ...rows.map((r) => r.length))
      if (ctx.tables && rows.length > 1 && width > 1) {
        const pad = (r) => Array.from({ length: width }, (_, i) => r[i] || '')
        out.push(tableMarkdown(pad(rows[0]), rows.slice(1).map(pad)))
      } else {
        out.push(...rows.map((r) => r.filter(Boolean).join(' · ')).filter(Boolean))
      }
    } else {
      out.push(...blocks(child, ctx))
    }
  }
  flush()
  return out
}

export function nodeToMarkdown(root, { links = true, tables = true, maxHeading = 4 } = {}) {
  return blocks(root, { links, tables, maxHeading }).join('\n\n')
}
