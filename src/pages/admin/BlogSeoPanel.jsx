import { useEffect, useRef, useState } from 'react'
import { API_BASE as BASE } from '../../lib/config.js'
import { META_MAX, isValidSlug, normalizeSlug, seoChecks, suggestKeyword } from '../../lib/blogSeo.js'

const SITE = 'tunefry.com/article/'

const inp = {
  background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 7,
  padding: '.5rem .75rem', color: '#f0f0f0', fontSize: '.85rem',
  outline: 'none', width: '100%', boxSizing: 'border-box',
}
const label = { color: '#555', fontSize: '.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 4, display: 'block' }

function errText(detail, fallback) {
  if (typeof detail === 'string') return detail
  if (detail && typeof detail === 'object' && detail.message) return detail.message
  return fallback
}

/* Admin-only SEO block shared by the artist review cards and the Tunefry
   compose form. `seo` = { slug, focus_keyword, meta_description, image_alt };
   AI Enhance rewrites title/body through onEnhanced and fills the SEO fields. */
export default function BlogSeoPanel({
  secret, onSessionExpired, postId, authorName, title, body, seo, onSeoChange, onEnhanced, disabled, lockSlug = false, currentSlug = '',
}) {
  const [suggestedSlug, setSuggestedSlug] = useState('')
  const [enhancing, setEnhancing] = useState(false)
  const [error, setError] = useState('')
  const [slugState, setSlugState] = useState({ status: 'idle', suggestion: '' })
  const keywordTouched = useRef(false)

  // Prefill the keyword until the admin types their own.
  useEffect(() => {
    if (!keywordTouched.current && !seo.focus_keyword && title) {
      onSeoChange({ focus_keyword: suggestKeyword(authorName, title) })
    }
  }, [title, authorName]) // eslint-disable-line react-hooks/exhaustive-deps

  // Live availability check (debounced). The server re-checks on save.
  useEffect(() => {
    const slug = normalizeSlug(seo.slug || '')
    if (!slug) { setSlugState({ status: 'idle', suggestion: '' }); return }
    if (!isValidSlug(slug)) { setSlugState({ status: 'invalid', suggestion: '' }); return }
    setSlugState((s) => ({ ...s, status: 'checking' }))
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      const qs = new URLSearchParams({ slug, ...(postId ? { exclude_id: postId } : {}) })
      fetch(`${BASE}/admin/blog/slug/suggest?${qs}`, { headers: { 'X-Admin-Secret': secret }, signal: ctrl.signal })
        .then((r) => (r.status === 403 ? (onSessionExpired(), null) : r.ok ? r.json() : null))
        .then((d) => { if (d) setSlugState({ status: d.available ? 'free' : 'taken', suggestion: d.suggestion }) })
        .catch(() => {})
    }, 400)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [seo.slug, postId, secret, onSessionExpired])

  const enhance = async () => {
    if (!title.trim() || !body.trim()) { setError('Write a title and body first.'); return }
    setEnhancing(true); setError('')
    try {
      const res = await fetch(`${BASE}/admin/blog/enhance`, {
        method: 'POST',
        headers: { 'X-Admin-Secret': secret, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, body, author_name: authorName || '', focus_keyword: (seo.focus_keyword || '').trim(),
          ...(postId ? { post_id: postId } : {}),
        }),
      })
      if (res.status === 403) { onSessionExpired(); return }
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(errText(data.detail, 'AI Enhance failed'))
      onEnhanced({ title: data.title, body: data.body })
      // A live post keeps its URL: offer the new slug instead of queueing a change.
      if (lockSlug) {
        setSuggestedSlug(data.slug && data.slug !== currentSlug ? data.slug : '')
        onSeoChange({ focus_keyword: data.focus_keyword, meta_description: data.meta_description })
      } else {
        onSeoChange({ slug: data.slug, focus_keyword: data.focus_keyword, meta_description: data.meta_description })
      }
    } catch (e) { setError(e.message) } finally { setEnhancing(false) }
  }

  const slug = normalizeSlug(seo.slug || '')
  const checks = seoChecks({
    title, slug, body, focusKeyword: seo.focus_keyword || '', metaDescription: seo.meta_description || '',
  })
  const passed = checks.filter((c) => c.ok).length
  const slugNote = {
    idle: lockSlug ? 'Leave as is to keep the live URL.' : 'Leave empty to build it from the artist name and title.',
    invalid: 'Lowercase letters, numbers and hyphens only.',
    checking: 'Checking…',
    free: 'Available.',
    taken: 'Already used.',
  }[slugState.status]

  return (
    <div style={{ border: '1px solid #222', borderRadius: 10, padding: '.85rem', background: '#0e0e0e', display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <span style={label}>Focus keyword</span>
          <input
            value={seo.focus_keyword || ''}
            onChange={(e) => { keywordTouched.current = true; onSeoChange({ focus_keyword: e.target.value }) }}
            placeholder="e.g. akashworldwide music producer"
            style={inp}
            maxLength={100}
          />
        </div>
        <button type="button" disabled={disabled || enhancing} onClick={enhance}
          title="Rewrites the copy around the focus keyword: title, URL slug, first sentence, H2s and meta description"
          style={{ padding: '.55rem 1rem', borderRadius: 8, border: '1px solid rgba(167,139,250,.35)', background: 'rgba(167,139,250,.1)', color: '#a78bfa', fontSize: '.82rem', fontWeight: 600, cursor: enhancing ? 'wait' : 'pointer', whiteSpace: 'nowrap' }}>
          {enhancing ? 'Enhancing…' : '✨ AI Enhance'}
        </button>
      </div>

      <div>
        <span style={label}>URL slug</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ color: '#555', fontSize: '.78rem', whiteSpace: 'nowrap' }}>{SITE}</span>
          <input
            value={seo.slug || ''}
            onChange={(e) => onSeoChange({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
            onBlur={() => seo.slug && seo.slug !== currentSlug && onSeoChange({ slug: normalizeSlug(seo.slug) })}
            placeholder="artist-name-title-words-blog"
            style={{ ...inp, fontFamily: 'ui-monospace, monospace', fontSize: '.8rem' }}
            maxLength={120}
          />
        </div>
        <div style={{ fontSize: '.72rem', marginTop: 4, color: slugState.status === 'taken' || slugState.status === 'invalid' ? '#f87171' : slugState.status === 'free' ? '#4ade80' : '#6b7280' }}>
          {slugNote}
          {slugState.status === 'taken' && slugState.suggestion && (
            <> <button type="button" onClick={() => onSeoChange({ slug: slugState.suggestion })}
              style={{ background: 'none', border: 'none', color: '#ff8a4c', cursor: 'pointer', fontSize: '.72rem', padding: 0, textDecoration: 'underline' }}>
              Use {slugState.suggestion}
            </button></>
          )}
        </div>
        {lockSlug && (
          <div style={{ fontSize: '.72rem', marginTop: 4, color: '#EAB308' }}>
            This post is live. Changing the URL makes the old one redirect (301) to the new one. Leave it unless you need to.
            {normalizeSlug(seo.slug || '') !== currentSlug && currentSlug && (
              <> <button type="button" onClick={() => onSeoChange({ slug: currentSlug })}
                style={{ background: 'none', border: 'none', color: '#ff8a4c', cursor: 'pointer', fontSize: '.72rem', padding: 0, textDecoration: 'underline' }}>Keep current URL</button></>
            )}
          </div>
        )}
        {lockSlug && suggestedSlug && suggestedSlug !== seo.slug && (
          <div style={{ fontSize: '.72rem', marginTop: 4, color: '#9ca3af' }}>
            AI suggests <code style={{ color: '#d1d5db' }}>{suggestedSlug}</code>{' '}
            <button type="button" onClick={() => { onSeoChange({ slug: suggestedSlug }); setSuggestedSlug('') }}
              style={{ background: 'none', border: 'none', color: '#ff8a4c', cursor: 'pointer', fontSize: '.72rem', padding: 0, textDecoration: 'underline' }}>Use this</button>
          </div>
        )}
      </div>

      <div>
        <span style={label}>Meta description <span style={{ textTransform: 'none', color: (seo.meta_description || '').length > META_MAX ? '#f87171' : '#555' }}>({(seo.meta_description || '').length}/{META_MAX})</span></span>
        <textarea value={seo.meta_description || ''} rows={2} maxLength={META_MAX}
          onChange={(e) => onSeoChange({ meta_description: e.target.value })}
          placeholder="140–160 characters with the focus keyword. Leave empty to use the opening lines."
          style={{ ...inp, resize: 'vertical' }} />
      </div>

      <div>
        <span style={label}>Cover image alt text</span>
        <input value={seo.image_alt || ''} maxLength={200} onChange={(e) => onSeoChange({ image_alt: e.target.value })}
          placeholder={`${authorName || 'Artist'} – ${title || 'Title'}`} style={inp} />
      </div>

      <details>
        <summary style={{ cursor: 'pointer', color: passed === checks.length ? '#4ade80' : '#EAB308', fontSize: '.78rem', fontWeight: 600 }}>
          SEO checklist: {passed}/{checks.length}
        </summary>
        <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 4 }}>
          {checks.map((c) => (
            <li key={c.id} style={{ fontSize: '.76rem', color: c.ok ? '#9ca3af' : '#f87171' }}>{c.ok ? '✓' : '✗'} {c.label}</li>
          ))}
        </ul>
      </details>

      {error && <div style={{ color: '#f87171', fontSize: '.78rem' }}>{error}</div>}
    </div>
  )
}
