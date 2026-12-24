// Admin-side helpers for Tunefry Daily posts, shared by the compose form, the
// artist review cards and the "edit a published post" editor.

export const ADMIN_BODY_TOOLS = ['h2', 'h3', 'h4', 'bold', 'italic', 'underline', 'link', 'image', 'ul', 'ol', 'table']
export const ARTIST_BODY_TOOLS = ['h2', 'h3', 'bold', 'italic', 'underline', 'ul', 'ol']

export const BLOG_CATEGORIES = [
  { id: 'artist_journey', label: 'Artist Journey' },
  { id: 'song_release', label: 'Song Release' },
  { id: 'informative', label: 'Informative' },
  { id: 'success_story', label: 'Success Story' },
]

// FastAPI `detail` → readable text (string, validation array, or {error|message}).
export function blogErrorText(detail, fallback) {
  if (typeof detail === 'string' && detail) return detail
  if (Array.isArray(detail) && detail.length) {
    return detail.map((d) => { const f = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : ''; return f && f !== 'body' ? `${f}: ${d.msg}` : d.msg }).join('; ')
  }
  if (detail && typeof detail.message === 'string') return detail.message
  if (detail && typeof detail.error === 'string') return detail.error
  return fallback
}

// The fields every blog save sends besides title/body (empty → server default).
export function seoPayload(seo) {
  const out = {}
  if (seo?.slug?.trim()) out.slug = seo.slug.trim()
  if (seo?.focus_keyword !== undefined) out.focus_keyword = seo.focus_keyword
  if (seo?.meta_description !== undefined) out.meta_description = seo.meta_description
  if (seo?.image_alt !== undefined) out.image_alt = seo.image_alt
  return out
}

// 409 slug_taken carries a free alternative: offer it instead of a dead end.
export function blogSaveError(detail, fallback) {
  if (detail && detail.error === 'slug_taken') {
    return { message: `That URL slug is already used. Try ${detail.suggestion}.`, suggestion: detail.suggestion }
  }
  return { message: blogErrorText(detail, fallback) }
}

// --- Editing a published post ----------------------------------------------

export function editStateFromPost(post) {
  return {
    title: post.final_title || post.original_title || '',
    body: post.final_body || post.original_body || '',
    category: post.category || BLOG_CATEGORIES[0].id,
    imageKeys: [...(post.cover_image_keys || [])],
    seo: {
      slug: post.slug || '',
      focus_keyword: post.focus_keyword || '',
      meta_description: post.meta_description || '',
      image_alt: post.image_alt || '',
    },
  }
}

export function editSlugChanged(post, seo) {
  const next = (seo?.slug || '').trim()
  return !!next && next !== (post.slug || '')
}

// The URL only travels when the admin actually changed it, so a legacy slug
// ("title-a1b2c3") is never mistaken for a rename.
export function buildEditPayload(post, state, confirmSlugChange) {
  const slugChanged = editSlugChanged(post, state.seo)
  return {
    final_title: state.title.trim(),
    final_body: state.body.trim(),
    category: state.category,
    cover_image_keys: state.imageKeys,
    ...seoPayload({ ...state.seo, slug: slugChanged ? state.seo.slug : '' }),
    confirm_slug_change: slugChanged && !!confirmSlugChange,
  }
}

export function editIsDirty(post, state) {
  return JSON.stringify(editStateFromPost(post)) !== JSON.stringify({ ...state, title: state.title, body: state.body })
}

// "Edited" only when the change is more than the publish moment itself.
export function wasEdited(post) {
  if (!post?.updated_at || !post?.published_at) return false
  return new Date(post.updated_at).getTime() - new Date(post.published_at).getTime() > 60_000
}
