import { useState } from 'react'
import { API_BASE as BASE } from '../../lib/config.js'
import BodyEditor from '../../components/blog/BodyEditor'
import BlogSeoPanel from './BlogSeoPanel'
import BlogImagePicker from './BlogImagePicker'
import {
  ADMIN_BODY_TOOLS, BLOG_CATEGORIES, blogSaveError, buildEditPayload, editIsDirty,
  editSlugChanged, editStateFromPost,
} from '../../lib/blogAdmin.js'
import { clearDraft, draftKey } from '../../lib/blogDraft.js'
import { blogImageAlt } from '../../lib/blogImage.js'

const inp = {
  background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 7,
  padding: '.5rem .75rem', color: '#f0f0f0', fontSize: '.85rem',
  outline: 'none', width: '100%', boxSizing: 'border-box',
}

/* Edit a post that is already live. Saves in place through
   PATCH /admin/blog/{id}/edit: same URL (unless changed on purpose), same
   publish date and flags, and the artist is not notified again. */
export default function BlogPostEditor({ post, secret, onSessionExpired, onSaved, onCancel }) {
  const [state, setState] = useState(() => editStateFromPost(post))
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const set = (patch) => setState((s) => ({ ...s, ...patch }))
  const setSeo = (patch) => setState((s) => ({ ...s, seo: { ...s.seo, ...patch } }))
  const authorName = post.author_type === 'tunefry' ? 'Tunefry' : (post.author_name || 'Tunefry')
  const dirty = editIsDirty(post, state)

  const save = async () => {
    if (!state.title.trim() || !state.body.trim()) { setMsg('Title and body are required.'); return }
    if (state.imageKeys.length === 0) { setMsg('At least 1 image is required.'); return }
    const slugChanged = editSlugChanged(post, state.seo)
    if (slugChanged && !window.confirm('This post is live. Change the URL? The old URL will redirect to the new one.')) return
    setSaving(true); setMsg('')
    try {
      const res = await fetch(`${BASE}/admin/blog/${post.id}/edit`, {
        method: 'PATCH',
        headers: { 'X-Admin-Secret': secret, 'Content-Type': 'application/json' },
        body: JSON.stringify(buildEditPayload(post, state, slugChanged)),
      })
      if (res.status === 403) { onSessionExpired(); return }
      if (!res.ok) {
        const b = await res.json().catch(() => ({}))
        const err = blogSaveError(b.detail, 'Save failed')
        if (err.suggestion) setSeo({ slug: err.suggestion })
        throw new Error(err.message)
      }
      const updated = await res.json()
      clearDraft(draftKey.edit(post.id))
      onSaved(updated)
    } catch (e) { setMsg(e.message) } finally { setSaving(false) }
  }

  const cancel = () => {
    if (dirty && !window.confirm('Discard your unsaved changes?')) return
    if (dirty) clearDraft(draftKey.edit(post.id))
    onCancel()
  }

  const locked = saving || busy

  return (
    <div style={{ borderTop: '1px solid #1a1a1a', marginTop: 12, paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ color: '#555', fontSize: '.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>Editing live post</div>
      <input placeholder="Title" value={state.title} onChange={(e) => set({ title: e.target.value })} style={inp} />
      <BodyEditor
        value={state.body}
        images={state.imageKeys}
        defaultImageAlt={blogImageAlt(authorName, state.title)}
        autosave={{
          key: draftKey.edit(post.id),
          title: state.title,
          baseUpdatedAt: post.updated_at,
          onRestore: (d) => set({ title: d.title, body: d.body }),
        }}
        onChange={(v) => set({ body: v })}
        tools={ADMIN_BODY_TOOLS}
        maxLength={60000}
        minHeight={240}
        placeholder="Body"
        textareaStyle={inp}
      />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {BLOG_CATEGORIES.map((c) => (
          <button key={c.id} type="button" onClick={() => set({ category: c.id })}
            style={{ padding: '.4rem .8rem', borderRadius: 100, border: `1px solid ${state.category === c.id ? 'rgba(255,107,43,.4)' : '#2a2a2a'}`, background: state.category === c.id ? 'rgba(255,107,43,.12)' : 'transparent', color: state.category === c.id ? '#ff8a4c' : '#9ca3af', fontSize: '.78rem', fontWeight: 600, cursor: 'pointer' }}>
            {c.label}
          </button>
        ))}
      </div>
      <BlogImagePicker
        secret={secret} onSessionExpired={onSessionExpired}
        keys={state.imageKeys} onChange={(imageKeys) => set({ imageKeys })}
        title={state.title} authorName={authorName} disabled={saving} onBusy={setBusy}
      />
      <BlogSeoPanel
        secret={secret}
        onSessionExpired={onSessionExpired}
        postId={post.id}
        authorName={authorName}
        title={state.title}
        body={state.body}
        seo={state.seo}
        onSeoChange={setSeo}
        onEnhanced={(d) => set({ title: d.title, body: d.body })}
        lockSlug
        currentSlug={post.slug}
        disabled={locked}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" disabled={locked || !dirty} onClick={save}
          style={{ padding: '.55rem 1.2rem', borderRadius: 8, border: 'none', background: locked || !dirty ? '#1a1a1a' : 'linear-gradient(135deg,#ff6b2b,#ff4500)', color: locked || !dirty ? '#444' : '#fff', fontSize: '.85rem', fontWeight: 600, cursor: locked ? 'wait' : dirty ? 'pointer' : 'default' }}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" disabled={saving} onClick={cancel}
          style={{ padding: '.55rem 1rem', borderRadius: 8, border: '1px solid #2a2a2a', background: 'transparent', color: '#9ca3af', fontSize: '.85rem', fontWeight: 600, cursor: 'pointer' }}>
          Cancel
        </button>
        {post.slug && (
          <a href={`/article/${post.slug}?fresh=${Date.now()}`} target="_blank" rel="noreferrer" style={{ color: '#ff8a4c', fontSize: '.78rem' }}>View live article ↗</a>
        )}
        {msg && <span style={{ color: '#f87171', fontSize: '.82rem' }}>{msg}</span>}
      </div>
      <div style={{ color: '#6b7280', fontSize: '.72rem' }}>Edits appear on the public site within about a minute (the View live article link always shows the newest copy). The artist is not notified.</div>
    </div>
  )
}
