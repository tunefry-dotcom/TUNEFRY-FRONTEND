import { describe, it, expect } from 'vitest'
import { safeHref, isExternalUrl, normalizeUrl, linkMarkdown } from '../src/lib/blogLinks.js'
import { parseInline, plainInline } from '../src/lib/blogBody.js'

const link = (href, external, nofollow, children) => ({ link: { href, external, nofollow }, children })

describe('blog links', () => {
  it('allows web, mail and in-site addresses only', () => {
    for (const ok of ['https://x.com/a', 'http://x.com', 'mailto:a@b.com', '/pricing', '#faq']) expect(safeHref(ok)).toBe(ok)
    for (const bad of ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', '//evil.com', '/\\evil.com', 'pricing', 'https://']) {
      expect(safeHref(bad)).toBeNull()
    }
  })

  it('treats tunefry.com as internal', () => {
    expect(isExternalUrl('https://www.tunefry.com/pricing')).toBe(false)
    expect(isExternalUrl('/pricing')).toBe(false)
    expect(isExternalUrl('https://tunefry.com.evil.com')).toBe(true)
  })

  it('parses markdown and <a> links', () => {
    expect(parseInline('see [**our** plans](/pricing).')).toEqual(['see ', link('/pricing', false, false, [{ bold: ['our'] }, ' plans']), '.'])
    expect(parseInline('[w](https://en.wikipedia.org/wiki/A_(b) "nofollow")'))
      .toEqual([link('https://en.wikipedia.org/wiki/A_(b)', true, true, ['w'])])
    expect(parseInline('<a href="https://x.com" rel="nofollow">x</a>')).toEqual([link('https://x.com', true, true, ['x'])])
  })

  it('shows unsafe links as plain text', () => {
    const src = '[x](javascript:alert%281%29)'
    expect(parseInline(src)).toEqual([src])
    expect(parseInline('<a href="javascript:alert(1)">x</a>')).toEqual(['<a href="javascript:alert(1)">x</a>'])
  })

  it('round-trips what the dialog inserts', () => {
    expect(normalizeUrl('example.com/a')).toBe('https://example.com/a')
    const md = linkMarkdown('a [b]', 'https://x.com/(y)', true)
    expect(md).toBe('[a b](https://x.com/%28y%29 "nofollow")')
    expect(plainInline(md)).toBe('a b')
  })
})
