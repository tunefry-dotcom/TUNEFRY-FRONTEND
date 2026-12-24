import { describe, it, expect } from 'vitest'
import { readDraft, writeDraft, clearDraft, restorableDraft } from '../src/lib/blogDraft.js'

function memory() {
  const map = new Map()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  }
}

describe('blog drafts', () => {
  it('round-trips and clears', () => {
    const s = memory()
    writeDraft('k', { title: 'T', body: 'B' }, s)
    expect(readDraft('k', s)).toEqual({ title: 'T', body: 'B' })
    clearDraft('k', s)
    expect(readDraft('k', s)).toBeNull()
  })

  it('survives broken or unavailable storage', () => {
    const broken = { getItem: () => 'not json', setItem: () => { throw new Error('quota') }, removeItem: () => { throw new Error('no') } }
    expect(readDraft('k', broken)).toBeNull()
    expect(writeDraft('k', { body: '' }, broken)).toBe(false)
    expect(() => clearDraft('k', broken)).not.toThrow()
  })

  it('offers a draft only when it differs and matches the server version', () => {
    const draft = { title: 'T', body: 'new', baseUpdatedAt: 'v1' }
    expect(restorableDraft(draft, { title: 'T', body: 'old', baseUpdatedAt: 'v1' })).toBe(draft)
    expect(restorableDraft(draft, { title: 'T', body: 'old', baseUpdatedAt: 'v2' })).toBeNull()
    expect(restorableDraft(draft, { title: 'T', body: 'new', baseUpdatedAt: 'v1' })).toBeNull()
  })
})
