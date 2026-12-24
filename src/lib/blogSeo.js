// Tunefry Daily SEO helpers for the admin panel. buildSlug mirrors the
// backend's blog/service.py build_slug (the server stays the authority: it
// re-checks format and uniqueness on save).
import { parseBlogBody, plainInline } from './blogBody.js'

const STOP_WORDS = new Set('a an the of and or for to in on at by with from is are was be as into its it this that'.split(' '))
export const SLUG_SUFFIX = '-blog'
const SLUG_BASE_MAX = 75
export const SLUG_MAX = 90
export const META_MIN = 140
export const META_MAX = 160
export const TITLE_MAX = 60

export function asciiSlug(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function trimWords(slug, max) {
  if (slug.length <= max) return slug
  const cut = slug.slice(0, max)
  return (cut.includes('-') ? cut.slice(0, cut.lastIndexOf('-')) : cut).replace(/^-+|-+$/g, '')
}

export function buildSlug(authorName, title) {
  const authorWords = asciiSlug(authorName).split('-').filter(Boolean)
  let words = asciiSlug(title).split('-').filter((w) => w && !STOP_WORDS.has(w))
  if (authorWords.length && authorWords.every((w, i) => words[i] === w)) words = words.slice(authorWords.length)
  const stem = trimWords([...authorWords, ...words].join('-') || 'tunefry-daily', SLUG_BASE_MAX)
  return `${stem}${SLUG_SUFFIX}`
}

export function normalizeSlug(raw) {
  const slug = trimWords(asciiSlug(raw), SLUG_MAX - SLUG_SUFFIX.length)
  if (!slug) return ''
  return slug.endsWith(SLUG_SUFFIX) ? slug : `${slug}${SLUG_SUFFIX}`
}

export function isValidSlug(slug) {
  return !!slug && slug.length <= SLUG_MAX && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
}

// "akashworldwide" + "...Indian Multi-Genre Music Producer" -> "akashworldwide music producer".
// Titles usually end on their noun phrase; the admin can overwrite it.
export function suggestKeyword(authorName, title) {
  const author = String(authorName || '').trim()
  const authorWords = new Set(asciiSlug(author).split('-'))
  const words = String(title || '')
    .split(/[^A-Za-z0-9À-ɏ]+/)
    .filter((w) => w && !STOP_WORDS.has(w.toLowerCase()) && !authorWords.has(asciiSlug(w)))
  const tail = words.slice(-2).join(' ').toLowerCase()
  return [author, tail].filter(Boolean).join(' ').trim()
}

function firstSentence(body) {
  const first = parseBlogBody(body).find((b) => b.type === 'p')
  if (!first) return ''
  return plainInline(first.text).split(/(?<=[.!?])\s/)[0]
}

// Same rules the backend's ai.seo_checks applies after AI Enhance.
export function seoChecks({ title = '', slug = '', body = '', focusKeyword = '', metaDescription = '' }) {
  const kw = focusKeyword.trim().toLowerCase()
  const kwWords = kw.split(/[^a-z0-9]+/).filter(Boolean)
  const blocks = parseBlogBody(body)
  const h2s = blocks.filter((b) => b.type === 'h2').map((b) => plainInline(b.text).toLowerCase())
  const words = body.split(/\s+/).filter(Boolean).length
  const slugWords = slug.split('-')
  return [
    { id: 'keyword_in_title', label: 'Keyword in the title', ok: !!kw && title.toLowerCase().includes(kw) },
    { id: 'title_length', label: `Title ≤ ${TITLE_MAX} characters (${title.length})`, ok: title.length > 0 && title.length <= TITLE_MAX },
    { id: 'keyword_in_slug', label: 'Keyword words in the URL slug', ok: kwWords.length > 0 && kwWords.every((w) => slugWords.includes(w)) },
    { id: 'keyword_in_first_sentence', label: 'Keyword in the first sentence', ok: !!kw && firstSentence(body).toLowerCase().includes(kw) },
    { id: 'h2_count', label: `2–4 H2 sub-headings (${h2s.length})`, ok: h2s.length >= 2 && h2s.length <= 6 },
    { id: 'keyword_in_h2', label: 'Keyword in at least one H2', ok: !!kw && h2s.some((h) => h.includes(kw)) },
    { id: 'meta_length', label: `Meta description ${META_MIN}–${META_MAX} chars with keyword (${metaDescription.length})`, ok: metaDescription.length >= META_MIN - 20 && metaDescription.length <= META_MAX && !!kw && metaDescription.toLowerCase().includes(kw) },
    { id: 'word_count', label: `200–1000 words (${words})`, ok: words >= 200 && words <= 1000 },
  ]
}
