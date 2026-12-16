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

const H2_RE = /^#{1,3}\s+/
const UL_RE = /^\s*[-*•]\s+/
const OL_RE = /^\s*\d+[.)]\s+/

export function toggleHeading(value, start, end) {
  return replaceLines(value, start, end, (lines) => {
    const allHeadings = lines.filter((l) => l.trim()).every((l) => H2_RE.test(l))
    return lines.map((l) => {
      if (!l.trim()) return l
      return allHeadings ? l.replace(H2_RE, '') : `## ${l.replace(H2_RE, '').replace(UL_RE, '').replace(OL_RE, '')}`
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
      const bare = l.replace(UL_RE, '').replace(OL_RE, '').replace(H2_RE, '')
      if (all) return bare
      n += 1
      return ordered ? `${n}. ${bare}` : `- ${bare}`
    })
  })
}

export function tableMarkdown(headers, rows) {
  const cols = headers.length
  const head = `| ${headers.map((h, i) => h.trim() || `Column ${i + 1}`).join(' | ')} |`
  const sep = `|${' --- |'.repeat(cols)}`
  const body = Array.from({ length: rows }, () => `|${'   |'.repeat(cols)}`)
  return [head, sep, ...body].join('\n')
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
