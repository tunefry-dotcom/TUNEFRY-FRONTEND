import { useState } from 'react'
import { API_BASE } from '../../lib/config.js'

export const ALT_MAX = 125

// Places one of the post's extra images (never the cover) inside the article.
export default function ImageDialog({ keys, defaultAlt = '', onInsert, onCancel }) {
  const [key, setKey] = useState(keys[0] || '')
  const [alt, setAlt] = useState(defaultAlt.slice(0, ALT_MAX))
  const chosen = keys.includes(key) ? key : keys[0]

  return (
    <div className="be-dialog" role="dialog" aria-label="Insert image">
      {!chosen ? (
        <p className="be-hint">Upload a second image first. The first one is the cover and already shows at the top.</p>
      ) : (
        <>
          <div className="be-thumbs">
            {keys.map((k) => (
              <button key={k} type="button" className={`be-thumb${k === chosen ? ' is-on' : ''}`} aria-pressed={k === chosen} onClick={() => setKey(k)}>
                <img src={`${API_BASE}/blog/assets/${k}`} alt={k} />
              </button>
            ))}
          </div>
          <label className="be-field">Alt text (describe the picture) · {alt.length}/{ALT_MAX}
            <input value={alt} maxLength={ALT_MAX} onChange={(e) => setAlt(e.target.value)} autoFocus />
          </label>
        </>
      )}
      <div className="be-tb-actions">
        {chosen && <button type="button" className="be-btn be-btn--primary" disabled={!alt.trim()} onClick={() => onInsert(chosen, alt)}>Insert at cursor</button>}
        <button type="button" className="be-btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}
