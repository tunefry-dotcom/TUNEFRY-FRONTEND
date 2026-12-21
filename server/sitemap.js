const SITE_URL = 'https://www.tunefry.com'
const API_BASE = process.env.VITE_API_BASE || 'https://backend1-xzx5.onrender.com'

export const SITEMAP_STATIC_ROUTES = [
  '/',
  '/services',
  '/pricing',
  '/daily-public',
  '/distribution',
  '/playlist-pitching',
  '/callertune',
  '/song-transfer',
  '/content-id',
  '/artists',
  '/reviews',
  '/trending',
  '/refer-earn-public',
  '/about',
  '/contact',
  '/signup',
  '/terms',
  '/privacy',
  '/refund',
]

export async function fetchAllPosts() {
  const get = async (page) => {
    const res = await fetch(`${API_BASE}/blog/posts?page=${page}&per_page=15`, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error(`blog/posts page ${page}: HTTP ${res.status}`)
    return res.json()
  }
  const first = await get(1)
  let posts = first.posts || []
  for (let p = 2; p <= (first.total_pages || 1); p++) posts = posts.concat((await get(p)).posts || [])
  return posts
}

export async function fetchAllReviews() {
  const res = await fetch(`${API_BASE}/reviews`, { signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`reviews: HTTP ${res.status}`)
  const list = await res.json()
  return Array.isArray(list) ? list : []
}

const xml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const day = (iso) => (iso ? String(iso).slice(0, 10) : '')

// Google video sitemap entry: lets Google find the review videos even before
// it renders the page. Values must match the page's VideoObject.
function videoTag(r) {
  if (r.kind !== 'showcase' || !r.video_url || !r.cover_image_url) return ''
  const name = `${r.artist_name || 'Artist'} – Tunefry Review`
  const desc = String(r.review_text || `${r.artist_name} reviews Tunefry music distribution.`).replace(/\s+/g, ' ').trim().slice(0, 2000)
  const parts = [
    `<video:thumbnail_loc>${xml(r.cover_image_url)}</video:thumbnail_loc>`,
    `<video:title>${xml(name)}</video:title>`,
    `<video:description>${xml(desc)}</video:description>`,
    `<video:content_loc>${xml(r.video_url)}</video:content_loc>`,
  ]
  if (r.video_duration_s > 0) parts.push(`<video:duration>${Math.round(r.video_duration_s)}</video:duration>`)
  if (r.published_at) parts.push(`<video:publication_date>${xml(r.published_at)}</video:publication_date>`)
  return `<video:video>${parts.join('')}</video:video>`
}

export function buildSitemap(staticRoutes, posts, reviews = []) {
  const urls = staticRoutes.map((p) => `  <url><loc>${xml(SITE_URL + p)}</loc></url>`)
  for (const post of posts) {
    if (!post?.slug) continue
    const lastmod = (post.updated_at || post.published_at) ? `<lastmod>${xml(day(post.updated_at || post.published_at))}</lastmod>` : ''
    urls.push(`  <url><loc>${xml(`${SITE_URL}/article/${encodeURIComponent(post.slug)}`)}</loc>${lastmod}</url>`)
  }
  for (const r of reviews) {
    if (!r?.slug) continue
    const when = r.updated_at || r.published_at
    const lastmod = when ? `<lastmod>${xml(day(when))}</lastmod>` : ''
    urls.push(`  <url><loc>${xml(`${SITE_URL}/reviews/${encodeURIComponent(r.slug)}`)}</loc>${lastmod}${videoTag(r)}</url>`)
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${urls.join('\n')}\n</urlset>\n`
}
