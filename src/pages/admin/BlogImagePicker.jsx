import { useState } from 'react'
import { API_BASE as BASE } from '../../lib/config.js'
import { BLOG_IMAGE_ACCEPT, WEBP_HINT, validateBlogImage } from '../../lib/blogImage'
import { blogErrorText } from '../../lib/blogAdmin.js'

/* 1–2 WebP cover-image slots, shared by the compose form and the editor for
   published posts. The file is named after the title and author on the server,
   so uploads wait until a title exists. */
export default function BlogImagePicker({
  secret, onSessionExpired, keys, onChange, title, authorName = 'Tunefry', disabled, onBusy,
}) {
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState('')
  const hasTitle = !!title.trim()

  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (keys.length >= 2) { setMsg('Maximum 2 images.'); return }
    if (!hasTitle) { setMsg('Write the title first: the image file is named after it.'); return }
    const problem = validateBlogImage(file)
    if (problem) { setMsg(problem); return }
    setUploading(true); onBusy?.(true); setMsg('')
    try {
      const form = new FormData()
      form.append('file', file)
      form.append('title', title.trim())
      form.append('author_name', authorName)
      const res = await fetch(`${BASE}/admin/blog/images`, { method: 'POST', headers: { 'X-Admin-Secret': secret }, body: form })
      if (res.status === 403) { onSessionExpired(); return }
      if (!res.ok) {
        const b = await res.json().catch(() => ({}))
        throw new Error(blogErrorText(b.detail, 'Upload failed'))
      }
      const { key } = await res.json()
      onChange([...keys, key])
    } catch (err) { setMsg(err.message) } finally { setUploading(false); onBusy?.(false) }
  }

  return (
    <div>
      <div style={{ color: '#555', fontSize: '.72rem', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>Images ({keys.length}/2) · WebP only</div>
      <div style={{ color: '#6b7280', fontSize: '.72rem', marginBottom: 6 }}>
        {WEBP_HINT} Files are saved as <code style={{ color: '#9ca3af' }}>{authorName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-{'{title}'}-blog-xxxxxx.webp</code>{hasTitle ? '' : ' (enter the title first)'}.
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {keys.map((key, i) => (
          <div key={key} style={{ position: 'relative' }}>
            <img src={`${BASE}/blog/assets/${key}`} alt="" style={{ width: 90, height: 70, objectFit: 'cover', borderRadius: 6 }} />
            <button type="button" aria-label="Remove image" disabled={disabled}
              onClick={() => onChange(keys.filter((_, j) => j !== i))}
              style={{ position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: '50%', border: 'none', background: '#f87171', color: '#fff', fontSize: '.7rem', cursor: 'pointer', lineHeight: 1 }}>×</button>
          </div>
        ))}
        {keys.length < 2 && (
          <label title={hasTitle ? 'Add a WebP image' : 'Enter the title first'}
            style={{ width: 90, height: 70, border: '1px dashed #2a2a2a', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', fontSize: '.75rem', cursor: hasTitle ? 'pointer' : 'not-allowed', opacity: hasTitle ? 1 : 0.5 }}>
            {uploading ? '…' : '+ Add'}
            <input type="file" accept={BLOG_IMAGE_ACCEPT} style={{ display: 'none' }} onChange={upload} disabled={disabled || uploading || !hasTitle} />
          </label>
        )}
      </div>
      {msg && <div style={{ color: '#f87171', fontSize: '.76rem', marginTop: 6 }}>{msg}</div>}
    </div>
  )
}
