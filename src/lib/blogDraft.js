// Blog drafts kept on this device so a reload, crash or expired admin session
// does not lose writing. Every storage call is guarded: private mode and a full
// quota must never break the editor.

export const draftKey = {
  artist: (userId) => `tf_blog_draft_artist_${userId}`,
  compose: 'tf_blog_draft_compose',
  edit: (postId) => `tf_blog_draft_edit_${postId}`,
  review: (postId) => `tf_blog_draft_review_${postId}`,
}

const store = () => (typeof window === 'undefined' ? null : window.localStorage)

export function readDraft(key, storage) {
  try {
    const draft = JSON.parse((storage || store()).getItem(key))
    return draft && typeof draft.body === 'string' ? draft : null
  } catch { return null }
}

export function writeDraft(key, draft, storage) {
  try { (storage || store()).setItem(key, JSON.stringify(draft)); return true } catch { return false }
}

export function clearDraft(key, storage) {
  try { (storage || store()).removeItem(key) } catch { /* nothing to clear */ }
}

// A stored draft is only offered when it differs from what is on screen and was
// written against the same server version (another admin may have saved since).
export function restorableDraft(draft, { title, body, baseUpdatedAt = null }) {
  if (!draft) return null
  if ((draft.baseUpdatedAt ?? null) !== baseUpdatedAt) return null
  if (draft.title === title && draft.body === body) return null
  return draft
}
