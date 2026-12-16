import { describe, it, expect } from 'vitest'
import {
  buildEditPayload, editIsDirty, editSlugChanged, editStateFromPost, blogSaveError, wasEdited,
} from '../src/lib/blogAdmin.js'

const POST = {
  id: 'p1', slug: 'old-x1y2z3', final_title: 'Title', final_body: 'Body', category: 'informative',
  cover_image_keys: ['blog/a.webp'], focus_keyword: 'kw', meta_description: 'meta', image_alt: 'alt',
  published_at: '2026-12-16T10:00:00Z', updated_at: '2026-12-16T10:00:00Z',
}

describe('editing a published post', () => {
  it('builds the editor state from the post', () => {
    const s = editStateFromPost(POST)
    expect(s).toMatchObject({ title: 'Title', body: 'Body', category: 'informative', imageKeys: ['blog/a.webp'] })
    expect(s.seo).toEqual({ slug: 'old-x1y2z3', focus_keyword: 'kw', meta_description: 'meta', image_alt: 'alt' })
  })

  it('does not send the slug (or ask for confirmation) when it is unchanged', () => {
    const payload = buildEditPayload(POST, editStateFromPost(POST), true)
    expect(payload.slug).toBeUndefined()
    expect(payload.confirm_slug_change).toBe(false)
    expect(payload).toMatchObject({ final_title: 'Title', final_body: 'Body', cover_image_keys: ['blog/a.webp'] })
  })

  it('sends the slug and the confirmation only when it changed', () => {
    const state = editStateFromPost(POST)
    state.seo.slug = 'fresh-blog'
    expect(editSlugChanged(POST, state.seo)).toBe(true)
    const payload = buildEditPayload(POST, state, true)
    expect(payload.slug).toBe('fresh-blog')
    expect(payload.confirm_slug_change).toBe(true)
    expect(buildEditPayload(POST, state, false).confirm_slug_change).toBe(false)
  })

  it('detects unsaved changes', () => {
    const state = editStateFromPost(POST)
    expect(editIsDirty(POST, state)).toBe(false)
    expect(editIsDirty(POST, { ...state, body: 'Body!' })).toBe(true)
    expect(editIsDirty(POST, { ...state, imageKeys: ['blog/b.webp'] })).toBe(true)
  })

  it('shows "edited" only for real edits', () => {
    expect(wasEdited(POST)).toBe(false)
    expect(wasEdited({ ...POST, updated_at: '2026-12-17T08:00:00Z' })).toBe(true)
    expect(wasEdited({ ...POST, updated_at: null })).toBe(false)
  })

  it('turns a slug_taken 409 into a readable message with the suggestion', () => {
    const err = blogSaveError({ error: 'slug_taken', suggestion: 'x-2-blog' }, 'fallback')
    expect(err.suggestion).toBe('x-2-blog')
    expect(err.message).toMatch(/x-2-blog/)
    expect(blogSaveError('plain', 'fb').message).toBe('plain')
  })
})
