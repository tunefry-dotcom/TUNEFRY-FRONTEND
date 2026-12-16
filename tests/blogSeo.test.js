import { describe, it, expect } from 'vitest'
import { buildSlug, normalizeSlug, isValidSlug, suggestKeyword, seoChecks } from '../src/lib/blogSeo.js'

describe('blog SEO helpers', () => {
  it('builds artist-title-blog slugs like the backend', () => {
    expect(buildSlug('akashworldwide', 'akashworldwide : The Creative Journey of an Indian Multi-Genre Music Producer'))
      .toBe('akashworldwide-creative-journey-indian-multi-genre-music-producer-blog')
    expect(buildSlug('Beyoncé', 'Café Sessions')).toBe('beyonce-cafe-sessions-blog')
    expect(buildSlug('', '!!!')).toBe('tunefry-daily-blog')
  })

  it('normalizes and validates admin slugs', () => {
    expect(normalizeSlug('  My Custom URL!! ')).toBe('my-custom-url-blog')
    expect(normalizeSlug('already-blog')).toBe('already-blog')
    expect(isValidSlug('a-b-blog')).toBe(true)
    expect(isValidSlug('a--b')).toBe(false)
  })

  it('suggests artist + title noun phrase as the focus keyword', () => {
    expect(suggestKeyword('akashworldwide', 'akashworldwide : The Creative Journey of an Indian Multi-Genre Music Producer'))
      .toBe('akashworldwide music producer')
  })

  it('checks keyword placement', () => {
    const body = `akashworldwide music producer from Bengal makes songs.\n\n## Why akashworldwide music producer\n\ntext\n\n## Next\n\n${'w '.repeat(220)}`
    const checks = Object.fromEntries(seoChecks({
      title: 'akashworldwide music producer story',
      slug: 'akashworldwide-music-producer-story-blog',
      body,
      focusKeyword: 'akashworldwide music producer',
      metaDescription: `akashworldwide music producer ${'x'.repeat(115)}`,
    }).map((c) => [c.id, c.ok]))
    expect(Object.values(checks).every(Boolean)).toBe(true)
  })
})
