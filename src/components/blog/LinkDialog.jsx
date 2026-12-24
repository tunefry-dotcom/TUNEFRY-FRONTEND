import { useState } from 'react'
import { isExternalUrl, linkMarkdown, normalizeUrl, safeHref } from '../../lib/blogLinks'

export default function LinkDialog({ initialText, onInsert, onCancel }) {
  const [text, setText] = useState(initialText)
  const [url, setUrl] = useState('')
  const [nofollow, setNofollow] = useState(false)
  const href = safeHref(normalizeUrl(url))
  const external = !!href && isExternalUrl(href)
  const ready = !!href && !!text.trim()

  const insert = () => { if (ready) onInsert(linkMarkdown(text, href, external && nofollow)) }
  const onKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); insert() }
    if (e.key === 'Escape') onCancel()
  }

  return (
    <div className="be-dialog" role="dialog" aria-label="Insert link">
      <label className="be-field">Link text
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} autoFocus={!initialText} />
      </label>
      <label className="be-field">Address
        <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={onKeyDown} autoFocus={!!initialText} placeholder="/pricing or https://example.com" />
      </label>
      {url.trim() && !href && <p className="be-error">Use a web address, an email (mailto:) or a page path starting with /.</p>}
      {external && (
        <label className="be-check">
          <input type="checkbox" checked={nofollow} onChange={(e) => setNofollow(e.target.checked)} />
          nofollow (tell search engines not to credit this site)
        </label>
      )}
      {href && <p className="be-hint">{external ? 'External link: opens in a new tab.' : 'Internal link: opens in the same tab.'}</p>}
      <div className="be-tb-actions">
        <button type="button" className="be-btn be-btn--primary" disabled={!ready} onClick={insert}>Insert link</button>
        <button type="button" className="be-btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}
