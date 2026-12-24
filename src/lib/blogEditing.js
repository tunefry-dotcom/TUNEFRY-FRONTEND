import { TABLE_ROW_RE, TABLE_SEP_RE, splitRow } from './blogBody.js'

// Pure text edits behind the blog editor toolbar. Each takes the textarea's
// value + selection and returns { value, start, end } for the new state.

function lineBounds(value, start, end) {
  const from = value.lastIndexOf('\n', start - 1) + 1
  const nl = value.indexOf('\n', end > start && value[end - 1] === '\n' ? end - 1 : end)
  const to = nl === -1 ? value.length : nl
  return { from, to }
}

function replaceLines(value, start, end, mapLines) {
  const { from, to } = lineBounds(value, start, end)
  const lines = value.slice(from, to).split('\n')
  const next = mapLines(lines).join('\n')
  return { value: value.slice(0, from) + next + value.slice(to), start: from, end: from + next.length }
}

const HEADING_RE = /^#{1,4}\s+/
const UL_RE = /^\s*[-*•]\s+/
const OL_RE = /^\s*\d+[.)]\s+/

export function toggleHeading(value, start, end, level = 2) {
  const marker = `${'#'.repeat(level)} `
  return replaceLines(value, start, end, (lines) => {
    const allAtLevel = lines.filter((l) => l.trim()).every((l) => l.startsWith(marker))
    return lines.map((l) => {
      if (!l.trim()) return l
      const bare = l.replace(HEADING_RE, '')
      return allAtLevel ? bare : `${marker}${bare.replace(UL_RE, '').replace(OL_RE, '')}`
    })
  })
}

export function toggleList(value, start, end, ordered = false) {
  const re = ordered ? OL_RE : UL_RE
  return replaceLines(value, start, end, (lines) => {
    const filled = lines.filter((l) => l.trim())
    const all = filled.length > 0 && filled.every((l) => re.test(l))
    let n = 0
    return lines.map((l) => {
      if (!l.trim()) return l
      const bare = l.replace(UL_RE, '').replace(OL_RE, '').replace(HEADING_RE, '')
      if (all) return bare
      n += 1
      return ordered ? `${n}. ${bare}` : `- ${bare}`
    })
  })
}

// `rows` is a row count (blank table) or an array of cell arrays.
export function tableMarkdown(headers, rows) {
  const cell = (v) => String(v || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim()
  const head = `| ${headers.map((h, i) => cell(h) || `Column ${i + 1}`).join(' | ')} |`
  const sep = `|${' --- |'.repeat(headers.length)}`
  const body = Array.isArray(rows)
    ? rows.map((row) => `| ${headers.map((_, i) => cell(row[i])).join(' | ')} |`.replace(/\|  (?=\|)/g, '|   '))
    : Array.from({ length: rows }, () => `|${'   |'.repeat(headers.length)}`)
  return [head, sep, ...body].join('\n')
}

// The table the caret is inside, with the character range it occupies.
export function tableAtCursor(value, caret) {
  const lines = value.split('\n')
  const current = value.slice(0, caret).split('\n').length - 1
  if (!TABLE_ROW_RE.test(lines[current])) return null
  let top = current
  while (top > 0 && TABLE_ROW_RE.test(lines[top - 1])) top -= 1
  let head = top
  while (head + 1 < lines.length && TABLE_ROW_RE.test(lines[head]) && !TABLE_SEP_RE.test(lines[head + 1])) head += 1
  if (current < head || !TABLE_SEP_RE.test(lines[head + 1] || '')) return null
  let end = head + 2
  while (end < lines.length && TABLE_ROW_RE.test(lines[end])) end += 1
  const from = lines.slice(0, head).reduce((n, l) => n + l.length + 1, 0)
  const headCells = splitRow(lines[head])
  return {
    from,
    to: from + lines.slice(head, end).join('\n').length,
    head: headCells,
    rows: lines.slice(head + 2, end).map((l) => { const cells = splitRow(l); return headCells.map((_, i) => cells[i] ?? '') }),
  }
}

// Inserts a block on its own paragraph (blank line before and after).
export function insertBlock(value, start, end, block) {
  const before = value.slice(0, start).replace(/\s+$/, '')
  const after = value.slice(end).replace(/^\s+/, '')
  const pre = before ? `${before}\n\n` : ''
  const post = after ? `\n\n${after}` : '\n'
  const next = pre + block + post
  return { value: next, start: pre.length, end: pre.length + block.length }
}

export function replaceSelection(value, start, end, text) {
  return { value: value.slice(0, start) + text + value.slice(end), start: start + text.length, end: start + text.length }
}

const LINE_PREFIX_RE = /^(\s*(?:#{1,4}\s+|[-*•]\s+|\d+[.)]\s+)?)(.*?)(\s*)$/

// Wraps the selection in `open`/`close`, or unwraps it if already wrapped.
// Inline styles never span lines, so each selected line is wrapped on its own.
export function wrapInline(value, start, end, open, close = open) {
  const picked = value.slice(start, end)
  const lead = picked.length - picked.trimStart().length
  const trail = picked.trim() ? picked.length - picked.trimEnd().length : 0
  const s = start + lead
  const e = end - trail
  const text = value.slice(s, e)
  const splice = (from, to, next, selFrom, selLength) => ({
    value: value.slice(0, from) + next + value.slice(to), start: selFrom, end: selFrom + selLength,
  })

  if (!text) {
    const placeholder = 'text'
    return splice(s, e, `${open}${placeholder}${close}`, s + open.length, placeholder.length)
  }

  if (text.includes('\n')) {
    const next = text.split('\n').map((line) => {
      const [, prefix, body, space] = line.match(LINE_PREFIX_RE)
      return body ? `${prefix}${open}${body}${close}${space}` : line
    }).join('\n')
    return splice(s, e, next, s, next.length)
  }

  // A single "*" next to the selection may be half of a bold "**": italic is
  // only present when the run of asterisks is odd.
  const stars = (str, re) => (str.match(re)?.[0].length || 0)
  const isOwnMarker = (before, after) => open !== '*' || (stars(before, /\**$/) % 2 === 1 && stars(after, /^\**/) % 2 === 1)

  const before = value.slice(0, s)
  const after = value.slice(e)
  if (before.endsWith(open) && after.startsWith(close) && isOwnMarker(before, after)) {
    return splice(s - open.length, e + close.length, text, s - open.length, text.length)
  }
  if (text.length > open.length + close.length && text.startsWith(open) && text.endsWith(close)
      && (open !== '*' || (stars(text, /^\**/) % 2 === 1 && stars(text, /\**$/) % 2 === 1))) {
    const bare = text.slice(open.length, -close.length)
    return splice(s, e, bare, s, bare.length)
  }
  return splice(s, e, `${open}${text}${close}`, s + open.length, text.length)
}

const LIST_ITEM_RE = /^(\s*)([-*•]|(\d+)([.)]))(\s+)(.*)$/

// Enter inside a list: start the next item, or leave the list on an empty one.
// Returns null when the browser's normal Enter should happen.
export function continueList(value, caret) {
  const from = value.lastIndexOf('\n', caret - 1) + 1
  const nl = value.indexOf('\n', caret)
  const to = nl === -1 ? value.length : nl
  const m = value.slice(from, to).match(LIST_ITEM_RE)
  if (!m) return null
  const [, indent, marker, number, delimiter, space, content] = m
  if (caret - from < indent.length + marker.length + space.length) return null
  if (!content.trim()) {
    return { value: value.slice(0, from) + value.slice(to), start: from, end: from }
  }
  const insert = `\n${indent}${number ? `${Number(number) + 1}${delimiter}` : marker} `
  const at = caret + insert.length
  return { value: value.slice(0, caret) + insert + value.slice(caret), start: at, end: at }
}
