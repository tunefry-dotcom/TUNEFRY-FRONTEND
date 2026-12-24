import { describe, it, expect } from 'vitest'
import { nodeToMarkdown, hasFormatting } from '../src/lib/htmlPaste.js'

// Minimal DOM stand-ins: the converter only reads these members.
const text = (t) => ({ nodeType: 3, textContent: t, childNodes: [] })
function el(name, attrs, ...children) {
  return {
    nodeType: 1,
    nodeName: name.toUpperCase(),
    getAttribute: (k) => attrs?.[k] ?? null,
    childNodes: children.map((c) => (typeof c === 'string' ? text(c) : c)),
  }
}

describe('HTML paste', () => {
  // Google Docs wraps everything in a non-bold <b> and styles with spans.
  const docs = el('body', null, el('b', { style: 'font-weight:normal' },
    el('h1', null, el('span', { style: 'font-weight:700' }, 'Title')),
    el('p', null,
      el('span', null, 'Plain '),
      el('span', { style: 'font-weight:700' }, 'bold '),
      el('span', { style: 'font-style:italic' }, 'slanted'),
      el('span', null, ' and '),
      el('a', { href: 'https://x.com' }, el('span', { style: 'text-decoration:underline' }, 'link'))),
    el('ul', null, el('li', null, el('p', null, 'one')), el('li', null, el('p', null, 'two'))),
    el('table', null, el('tbody', null,
      el('tr', null, el('td', null, 'Feature'), el('td', null, 'Us')),
      el('tr', null, el('td', null, 'Royalty'), el('td', null, '100%'))))))

  it('converts a Google Docs clipboard', () => {
    expect(nodeToMarkdown(docs)).toBe([
      '## Title',
      'Plain **bold** *slanted* and [link](https://x.com)',
      '- one\n- two',
      '| Feature | Us |\n| --- | --- |\n| Royalty | 100% |',
    ].join('\n\n'))
  })

  it('drops links, tables and H4 for artists', () => {
    const md = nodeToMarkdown(docs, { links: false, tables: false, maxHeading: 3 })
    expect(md).not.toContain('](')
    expect(md).not.toContain('|')
    expect(nodeToMarkdown(el('body', null, el('h4', null, 'x')), { maxHeading: 3 })).toBe('### x')
  })

  it('never carries unsafe links or scripts across', () => {
    const body = el('body', null, el('p', null, el('a', { href: 'javascript:alert(1)' }, 'go')), el('script', null, 'alert(1)'))
    expect(nodeToMarkdown(body)).toBe('go')
  })

  it('only converts HTML that carries formatting', () => {
    expect(hasFormatting('<div><span>code</span></div>')).toBe(false)
    expect(hasFormatting('<p><strong>x</strong></p>')).toBe(true)
  })
})
