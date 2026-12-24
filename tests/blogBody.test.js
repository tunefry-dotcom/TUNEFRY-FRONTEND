import { describe, it, expect } from 'vitest'
import { parseBlogBody, parseInline, inlineImageIndex, headingId, plainInline } from '../src/lib/blogBody.js'

describe('parseBlogBody', () => {
  it('renders old plain posts as the same paragraphs', () => {
    const body = 'First para line one.\nline two.\n\nSecond para.\n\n\nThird.'
    expect(parseBlogBody(body)).toEqual([
      { type: 'p', text: 'First para line one.\nline two.' },
      { type: 'p', text: 'Second para.' },
      { type: 'p', text: 'Third.' },
    ])
  })

  it('parses H2/H3 with stable ids, demoting a lone # to H2', () => {
    const blocks = parseBlogBody('# Big\n\n## Why akashworldwide?\n\n### Sub\n\n## Why akashworldwide?')
    expect(blocks.map((b) => b.type)).toEqual(['h2', 'h2', 'h3', 'h2'])
    expect(blocks[1].id).toBe('why-akashworldwide')
    expect(blocks[3].id).toBe('why-akashworldwide-2')
  })

  it('heading directly under a paragraph line breaks the paragraph', () => {
    const blocks = parseBlogBody('Intro text\n## Heading\nMore text')
    expect(blocks.map((b) => b.type)).toEqual(['p', 'h2', 'p'])
  })

  it('parses bullet and numbered lists', () => {
    const blocks = parseBlogBody('- one\n* two\n• three\n\n1. a\n2) b')
    expect(blocks).toEqual([
      { type: 'ul', items: ['one', 'two', 'three'] },
      { type: 'ol', items: ['a', 'b'] },
    ])
  })

  it('parses a comparison table and pads short rows', () => {
    const blocks = parseBlogBody('| Feature | Tunefry | Label |\n|---|:---:|---|\n| Royalty | 100% | 50% |\n| Speed | Fast |')
    expect(blocks).toEqual([
      { type: 'table', head: ['Feature', 'Tunefry', 'Label'], rows: [['Royalty', '100%', '50%'], ['Speed', 'Fast', '']] },
    ])
  })

  it('a pipe line without a separator stays a paragraph', () => {
    expect(parseBlogBody('| not a table |')).toEqual([{ type: 'p', text: '| not a table |' }])
  })

  it('parses **bold** inline', () => {
    expect(parseInline('a **b** c')).toEqual(['a ', { bold: ['b'] }, ' c'])
    expect(parseInline('no bold')).toEqual(['no bold'])
  })

  it('nests italic, underline and bold', () => {
    expect(parseInline('**a *b* c**')).toEqual([{ bold: ['a ', { italic: ['b'] }, ' c'] }])
    expect(parseInline('*a **b** c*')).toEqual([{ italic: ['a ', { bold: ['b'] }, ' c'] }])
    expect(parseInline('<u>x <em>y</em></u>')).toEqual([{ underline: ['x ', { italic: ['y'] }] }])
    expect(parseInline('<b>x</b> and *y*.')).toEqual([{ bold: ['x'] }, ' and ', { italic: ['y'] }, '.'])
  })

  it('leaves underscores, arithmetic, footnote stars and other tags as text', () => {
    for (const s of ['period_month and _x_', '5*3*2', 'Terms* apply, see below*', '<script>x</script>']) {
      expect(parseInline(s)).toEqual([s])
    }
  })

  it('parses H4 and keeps syntax out of heading ids', () => {
    const [block] = parseBlogBody('#### The *real* <u>cost</u>')
    expect(block.type).toBe('h4')
    expect(block.id).toBe('the-real-cost')
    expect(plainInline('The *real* **cost**')).toBe('The real cost')
  })

  it('parses an image line as its own block', () => {
    expect(parseBlogBody('a\n![A studio](blog/tunefry-x-blog-1a2b3c.webp)\nb').map((b) => b.type)).toEqual(['p', 'img', 'p'])
    expect(parseBlogBody('![x](https://evil.com/x.png)')[0].type).toBe('p')
  })

  it('places an inline image before the second H2, else mid-article', () => {
    expect(inlineImageIndex(parseBlogBody('p\n\n## A\n\np\n\n## B\n\np'))).toBe(3)
    expect(inlineImageIndex(parseBlogBody('a\n\nb\n\nc\n\nd'))).toBe(2)
  })

  it('heading ids are ascii', () => {
    expect(headingId('Café **Sessions** 2026!')).toBe('cafe-sessions-2026')
  })
})
