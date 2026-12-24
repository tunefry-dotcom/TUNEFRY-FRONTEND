import { useMemo, useRef, useState } from 'react'
import BlogBody from './BlogBody'
import LinkDialog from './LinkDialog'
import {
  continueList, insertBlock, replaceSelection, tableMarkdown, toggleHeading, toggleList, wrapInline,
} from '../../lib/blogEditing'
import useAutosave from '../../lib/useAutosave'
import { blogHeadings, parseBlogBody } from '../../lib/blogBody'
import '../../styles/blog-editor.css'

const TOOL_LABELS = {
  h2: { label: 'H2', title: 'Make the selected line a sub-heading (H2)' },
  h3: { label: 'H3', title: 'Make the selected line a smaller sub-heading (H3)' },
  h4: { label: 'H4', title: 'Make the selected line a minor sub-heading (H4)' },
  bold: { label: <strong>B</strong>, title: 'Bold (Ctrl+B)' },
  italic: { label: <em>I</em>, title: 'Italic (Ctrl+I)' },
  underline: { label: <u>U</u>, title: 'Underline (Ctrl+U)' },
  link: { label: '🔗 Link', title: 'Insert a link (Ctrl+K)' },
  ul: { label: '• Bullets', title: 'Turn the selected lines into a bullet list' },
  ol: { label: '1. List', title: 'Turn the selected lines into a numbered list' },
  table: { label: '⊞ Comparison table', title: 'Insert a comparison table' },
}

function TableBuilder({ onInsert, onCancel }) {
  const [cols, setCols] = useState(3)
  const [rows, setRows] = useState(3)
  const [headers, setHeaders] = useState(['Feature', 'Option A', 'Option B', 'Option C'])
  return (
    <div className="be-table-builder" role="dialog" aria-label="Insert comparison table">
      <div className="be-tb-row">
        <label>Columns
          <select value={cols} onChange={(e) => setCols(Number(e.target.value))}>
            {[2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label>Rows
          <select value={rows} onChange={(e) => setRows(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <div className="be-tb-heads">
        {Array.from({ length: cols }, (_, i) => (
          <input
            key={i}
            value={headers[i] || ''}
            placeholder={`Column ${i + 1}`}
            aria-label={`Column ${i + 1} heading`}
            onChange={(e) => setHeaders((h) => h.map((v, j) => (j === i ? e.target.value : v)))}
          />
        ))}
      </div>
      <p className="be-hint">The first column is the row label (e.g. Royalty, Payout speed). Fill the cells in the text after inserting.</p>
      <div className="be-tb-actions">
        <button type="button" className="be-btn be-btn--primary" onClick={() => onInsert(tableMarkdown(headers.slice(0, cols), rows))}>Insert table</button>
        <button type="button" className="be-btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}

const WRAPS = { bold: ['**', '**'], italic: ['*', '*'], underline: ['<u>', '</u>'] }
const SHORTCUTS = { b: 'bold', i: 'italic', u: 'underline', k: 'link' }

// Textarea + formatting toolbar + live preview. `tools` picks the buttons
// (ADMIN_BODY_TOOLS / ARTIST_BODY_TOOLS in lib/blogAdmin.js).
export default function BodyEditor({
  value,
  onChange,
  tools = ['h2'],
  maxLength,
  minHeight = 180,
  placeholder,
  hint,
  textareaClassName = '',
  textareaStyle,
  id,
  // { key, title, baseUpdatedAt, onRestore({ title, body }) } — see lib/blogDraft.js
  autosave,
}) {
  const ref = useRef(null)
  const [preview, setPreview] = useState(false)
  const [tableOpen, setTableOpen] = useState(false)
  const [notice, setNotice] = useState('')
  // { start, end, text } — the selection the link will replace
  const [linkAt, setLinkAt] = useState(null)
  const draft = useAutosave({
    key: autosave?.key, title: autosave?.title, body: value, baseUpdatedAt: autosave?.baseUpdatedAt ?? null,
  })

  const apply = (fn) => {
    const ta = ref.current
    if (!ta) return
    const next = fn(value, ta.selectionStart, ta.selectionEnd)
    if (maxLength && next.value.length > maxLength) {
      setNotice(`That change would pass the ${maxLength.toLocaleString('en-IN')}-character limit, so nothing was added.`)
      return
    }
    setNotice('')
    onChange(next.value)
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(next.start, next.end)
    })
  }

  const run = (tool) => {
    if (preview) setPreview(false)
    if (tool === 'link') {
      const ta = ref.current
      const start = ta?.selectionStart ?? value.length
      const end = ta?.selectionEnd ?? value.length
      setLinkAt({ start, end, text: value.slice(start, end).replace(/\s+/g, ' ') })
      return
    }
    if (/^h[234]$/.test(tool)) apply((v, s, e) => toggleHeading(v, s, e, Number(tool[1])))
    else if (WRAPS[tool]) apply((v, s, e) => wrapInline(v, s, e, ...WRAPS[tool]))
    else if (tool === 'ul') apply((v, s, e) => toggleList(v, s, e, false))
    else if (tool === 'ol') apply((v, s, e) => toggleList(v, s, e, true))
    else if (tool === 'table') setTableOpen((o) => !o)
  }

  const onKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey) {
      const tool = !e.shiftKey && !e.altKey && SHORTCUTS[e.key.toLowerCase()]
      if (tool && tools.includes(tool)) { e.preventDefault(); run(tool) }
      return
    }
    if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.nativeEvent.isComposing) return
    const { selectionStart, selectionEnd } = e.target
    if (selectionStart !== selectionEnd || !continueList(value, selectionStart)) return
    e.preventDefault()
    apply(continueList)
  }

  const h2Count = useMemo(() => blogHeadings(parseBlogBody(value)).length, [value])

  return (
    <div className="be">
      <div className="be-toolbar" role="toolbar" aria-label="Formatting">
        {tools.map((t) => (
          <button key={t} type="button" className="be-btn" title={TOOL_LABELS[t].title} onClick={() => run(t)}>
            {TOOL_LABELS[t].label}
          </button>
        ))}
        <span className="be-count" aria-live="polite">{h2Count} sub-heading{h2Count === 1 ? '' : 's'}</span>
        <button type="button" className={`be-btn be-btn--ghost${preview ? ' is-on' : ''}`} onClick={() => setPreview((p) => !p)} aria-pressed={preview}>
          {preview ? 'Edit' : 'Preview'}
        </button>
      </div>

      {draft.pending && (
        <div className="be-restore" role="status">
          <span>
            An unsaved draft from {new Date(draft.pending.savedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} is
            on this device. Auto-save is paused until you choose.
          </span>
          <button type="button" className="be-btn be-btn--primary" onClick={() => { autosave.onRestore(draft.pending); draft.dismiss() }}>Restore</button>
          <button type="button" className="be-btn" onClick={draft.discard}>Discard</button>
        </div>
      )}

      {linkAt && (
        <LinkDialog
          initialText={linkAt.text}
          onCancel={() => setLinkAt(null)}
          onInsert={(md) => { setLinkAt(null); apply((v) => replaceSelection(v, linkAt.start, linkAt.end, md)) }}
        />
      )}

      {tableOpen && (
        <TableBuilder
          onCancel={() => setTableOpen(false)}
          onInsert={(md) => { setTableOpen(false); apply((v, s, e) => insertBlock(v, s, e, md)) }}
        />
      )}

      {preview ? (
        <div className="be-preview" style={{ minHeight }}>
          {value.trim() ? <BlogBody text={value} /> : <p className="be-hint">Nothing to preview yet.</p>}
        </div>
      ) : (
        <textarea
          id={id}
          ref={ref}
          className={textareaClassName}
          style={{ minHeight, resize: 'vertical', ...textareaStyle }}
          value={value}
          onChange={(e) => { setNotice(''); onChange(e.target.value) }}
          onKeyDown={onKeyDown}
          maxLength={maxLength}
          placeholder={placeholder}
        />
      )}
      {draft.savedAt && (
        <p className="be-hint">Saved on this device · {new Date(draft.savedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</p>
      )}
      {notice && <p className="be-error" role="alert">{notice}</p>}
      {hint && <p className="be-hint">{hint}</p>}
    </div>
  )
}
