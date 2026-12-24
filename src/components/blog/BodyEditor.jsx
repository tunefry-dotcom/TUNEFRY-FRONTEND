import { useMemo, useRef, useState } from 'react'
import BlogBody from './BlogBody'
import LinkDialog from './LinkDialog'
import ImageDialog from './ImageDialog'
import TableDialog from './TableDialog'
import { hasFormatting, nodeToMarkdown } from '../../lib/htmlPaste'
import {
  continueList, insertBlock, replaceSelection, tableAtCursor, toggleHeading, toggleList, wrapInline,
} from '../../lib/blogEditing'
import useAutosave from '../../lib/useAutosave'
import { IMAGE_RE, blogHeadings, parseBlogBody } from '../../lib/blogBody'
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
  table: { label: '⊞ Comparison table', title: 'Insert a table, or edit the one the cursor is in' },
  image: { label: '🖼 Image', title: 'Place an image inside the article' },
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
  images = [], // the post's image keys; the first is the cover
  defaultImageAlt = '',
}) {
  const ref = useRef(null)
  const [preview, setPreview] = useState(false)
  // null = closed; { table: null } = new table; { table, source } = editing one
  const [tableEdit, setTableEdit] = useState(null)
  const [imageAt, setImageAt] = useState(null)
  const extraImages = images.slice(1)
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
    else if (tool === 'table') {
      if (tableEdit) { setTableEdit(null); return }
      const table = tableAtCursor(value, ref.current?.selectionStart ?? value.length)
      setTableEdit({ table, source: table && value.slice(table.from, table.to) })
    } else if (tool === 'image') {
      setImageAt(ref.current?.selectionStart ?? value.length)
    }
  }

  const saveTable = (md) => {
    const { table, source } = tableEdit
    setTableEdit(null)
    if (!table) { apply((v, s, e) => insertBlock(v, s, e, md)); return }
    // The text may have moved while the grid was open: find the table again.
    const from = value.startsWith(source, table.from) ? table.from : value.indexOf(source)
    if (from < 0) { setNotice('That table was changed in the text, so it was not updated.'); return }
    apply((v) => replaceSelection(v, from, from + source.length, md))
  }

  const placeImage = (key, alt) => {
    const at = imageAt
    setImageAt(null)
    if (value.split('\n').some((line) => line.match(IMAGE_RE)?.[2] === key)) {
      setNotice('That image is already in the article. Delete its line first to move it.')
      return
    }
    const line = `![${alt.replace(/[[\]\n]/g, '').trim()}](${key})`
    apply((v) => insertBlock(v, Math.min(at, v.length), Math.min(at, v.length), line))
  }

  // Rich text becomes markdown. execCommand keeps Ctrl+Z working.
  const onPaste = (e) => {
    const html = e.clipboardData?.getData('text/html')
    if (!hasFormatting(html)) return
    const md = nodeToMarkdown(new DOMParser().parseFromString(html, 'text/html').body, {
      links: tools.includes('link'), tables: tools.includes('table'), maxHeading: tools.includes('h4') ? 4 : 3,
    })
    if (!md) return
    e.preventDefault()
    const { selectionStart: s, selectionEnd: end } = e.target
    const block = md.includes('\n')
    const next = block ? insertBlock(value, s, end, md) : replaceSelection(value, s, end, md)
    if (maxLength && next.value.length > maxLength) { apply(() => next); return }
    const pad = block ? `${s > 0 ? '\n\n' : ''}${md}\n\n` : md
    if (!document.execCommand('insertText', false, pad)) apply(() => next)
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

  const missingImage = preview && value.split('\n').some((line) => {
    const key = line.match(IMAGE_RE)?.[2]
    return key && !extraImages.includes(key)
  })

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

      {tableEdit && <TableDialog table={tableEdit.table} onCancel={() => setTableEdit(null)} onSave={saveTable} />}

      {imageAt !== null && (
        <ImageDialog keys={extraImages} defaultAlt={defaultImageAlt} onCancel={() => setImageAt(null)} onInsert={placeImage} />
      )}

      {missingImage && <p className="be-error" role="alert">The text places an image that is no longer attached to this post. It will not be shown.</p>}

      {preview ? (
        <div className="be-preview" style={{ minHeight }}>
          {value.trim() ? <BlogBody text={value} imageKeys={extraImages} /> : <p className="be-hint">Nothing to preview yet.</p>}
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
          onPaste={onPaste}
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
