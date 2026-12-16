import { describe, it, expect } from 'vitest'
import { toggleHeading, toggleList, tableMarkdown, insertBlock } from '../src/lib/blogEditing.js'
import { parseBlogBody } from '../src/lib/blogBody.js'
import { validateBlogImage, blogImageAlt } from '../src/lib/blogImage.js'

describe('blog editor edits', () => {
  it('toggles H2 on the cursor line only', () => {
    const v = 'Intro\nMy heading\nAfter'
    const at = v.indexOf('heading')
    const r = toggleHeading(v, at, at)
    expect(r.value).toBe('Intro\n## My heading\nAfter')
    expect(toggleHeading(r.value, at + 3, at + 3).value).toBe(v)
  })

  it('bullets every selected line and numbers ordered lists', () => {
    const v = 'one\ntwo\nthree'
    expect(toggleList(v, 0, v.length).value).toBe('- one\n- two\n- three')
    expect(toggleList(v, 0, v.length, true).value).toBe('1. one\n2. two\n3. three')
    expect(toggleList('- a\n- b', 0, 7).value).toBe('a\nb')
  })

  it('inserts a table that the parser reads back', () => {
    const md = tableMarkdown(['Feature', 'Tunefry', 'Label'], 2)
    const r = insertBlock('Before', 6, 6, md)
    const blocks = parseBlogBody(r.value)
    expect(blocks[0]).toEqual({ type: 'p', text: 'Before' })
    expect(blocks[1].type).toBe('table')
    expect(blocks[1].head).toEqual(['Feature', 'Tunefry', 'Label'])
    expect(blocks[1].rows).toHaveLength(2)
  })
})

describe('blog image rules', () => {
  const file = (type, size = 1000, name = 'x') => ({ type, size, name })
  it('accepts only WebP under 5 MB', () => {
    expect(validateBlogImage(file('image/webp'))).toBe('')
    expect(validateBlogImage(file('image/jpeg', 1000, 'a.jpg'))).toMatch(/WebP/)
    expect(validateBlogImage(file('image/png', 1000, 'a.png'))).toMatch(/WebP/)
    expect(validateBlogImage(file('image/webp', 6 * 1024 * 1024))).toMatch(/5 MB/)
  })
  it('builds the alt text from artist and title', () => {
    expect(blogImageAlt('akashworldwide', 'Creative Journey')).toBe('akashworldwide – Creative Journey')
    expect(blogImageAlt('', 'Only title')).toBe('Only title')
  })
})
