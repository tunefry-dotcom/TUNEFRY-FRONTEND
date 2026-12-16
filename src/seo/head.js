// Pure helpers that turn page SEO metadata into <head> tags.
// Used by the server renderer (string output) and by <Seo> on the client
// (which swaps the same tags into document.head on client-side navigation).

export const SITE_URL = 'https://www.tunefry.com'
export const SITE_NAME = 'Tunefry'
export const DEFAULT_IMAGE = `${SITE_URL}/tunefry-logo.png`
export const DEFAULT_DESCRIPTION =
  'Tunefry helps independent artists in India distribute music to Spotify, Apple Music, JioSaavn, Instagram and 100+ platforms, with playlist pitching, Content ID and caller tunes.'

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// JSON safe to embed inside <script>: no "</script>", no U+2028/2029 surprises.
export function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export function absoluteUrl(path) {
  if (!path) return SITE_URL + '/'
  if (/^https?:\/\//.test(path)) return path
  return SITE_URL + (path.startsWith('/') ? path : `/${path}`)
}

/**
 * meta = { title, description, path, robots, image, type, jsonLd: object|object[] }
 * Returns { title, tags } where tags is an HTML string of data-seo elements.
 */
export function buildHead(meta = {}) {
  const title = meta.title || SITE_NAME
  const description = meta.description || DEFAULT_DESCRIPTION
  const canonical = meta.path != null ? absoluteUrl(meta.path) : null
  const image = absoluteUrl(meta.image || DEFAULT_IMAGE)
  const type = meta.type || 'website'

  const t = []
  t.push(`<meta data-seo name="description" content="${esc(description)}">`)
  if (meta.robots) t.push(`<meta data-seo name="robots" content="${esc(meta.robots)}">`)
  if (canonical) t.push(`<link data-seo rel="canonical" href="${esc(canonical)}">`)
  t.push(`<meta data-seo property="og:site_name" content="${SITE_NAME}">`)
  t.push(`<meta data-seo property="og:type" content="${esc(type)}">`)
  t.push(`<meta data-seo property="og:title" content="${esc(title)}">`)
  t.push(`<meta data-seo property="og:description" content="${esc(description)}">`)
  if (canonical) t.push(`<meta data-seo property="og:url" content="${esc(canonical)}">`)
  t.push(`<meta data-seo property="og:image" content="${esc(image)}">`)
  t.push(`<meta data-seo property="og:locale" content="en_IN">`)
  t.push(`<meta data-seo name="twitter:card" content="summary_large_image">`)
  t.push(`<meta data-seo name="twitter:title" content="${esc(title)}">`)
  t.push(`<meta data-seo name="twitter:description" content="${esc(description)}">`)
  t.push(`<meta data-seo name="twitter:image" content="${esc(image)}">`)
  const blocks = meta.jsonLd ? (Array.isArray(meta.jsonLd) ? meta.jsonLd : [meta.jsonLd]) : []
  for (const block of blocks) {
    if (block) t.push(`<script data-seo type="application/ld+json">${safeJson(block)}</script>`)
  }
  return { title, tags: t.join('\n    ') }
}

export function renderHeadString(meta) {
  const { title, tags } = buildHead(meta)
  return `<title>${esc(title)}</title>\n    ${tags}`
}
