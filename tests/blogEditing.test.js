import { describe, it, expect } from 'vitest'
import { toggleHeading, toggleList, tableMarkdown, insertBlock, wrapInline, continueList, tableAtCursor } from '../src/lib/blogEditing.js'
import { parseBlogBody } from '../src/lib/blogBody.js'
import { validateBlogImage, blogImageAlt } from '../src/lib/blogImage.js'

describe('blog editor edits', () => {
  it('switches heading level and toggles it off', () => {
    expect(toggleHeading('## A', 3, 3, 3).value).toBe('### A')
    expect(toggleHeading('### A', 4, 4, 3).value).toBe('A')
  })

  it('wraps and unwraps a selection', () => {
    const r = wrapInline('a word b', 2, 7, '**')
    expect(r.value).toBe('a **word** b')
    expect(wrapInline(r.value, r.start, r.end, '**').value).toBe('a word b')
    // italic on already-bold text adds italic instead of eating a bold star
    expect(wrapInline('**word**', 2, 6, '*').value).toBe('***word***')
    expect(wrapInline('- one\n- two', 0, 11, '**').value).toBe('- **one**\n- **two**')
  })

  it('reads the table under the caret and writes it back', () => {
    const md = tableMarkdown(['Feature', 'Us'], [['Royalty', '100%'], ['Speed', '']])
    const v = `Intro\n\n${md}\n\nAfter`
    const t = tableAtCursor(v, v.indexOf('Royalty'))
    expect(t.head).toEqual(['Feature', 'Us'])
    expect(t.rows).toEqual([['Royalty', '100%'], ['Speed', '']])
    expect(v.slice(t.from, t.to)).toBe(md)
    expect(tableMarkdown(t.head, t.rows)).toBe(md)
    expect(tableAtCursor(v, 0)).toBeNull()
    expect(tableAtCursor('| not a table |', 3)).toBeNull()
  })

  it('continues a list on Enter and leaves it on an empty item', () => {
    expect(continueList('- a', 3).value).toBe('- a\n- ')
    expect(continueList('2. a', 4).value).toBe('2. a\n3. ')
    expect(continueList('- a\n- ', 6).value).toBe('- a\n')
    expect(continueList('plain', 5)).toBeNull()
    expect(continueList('- a', 0)).toBeNull()
  })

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
