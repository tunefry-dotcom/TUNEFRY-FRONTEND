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
  '/trending',
  '/refer-earn-public',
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

const xml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function buildSitemap(staticRoutes, posts) {
  const urls = staticRoutes.map((p) => `  <url><loc>${xml(SITE_URL + p)}</loc></url>`)
  for (const post of posts) {
    if (!post?.slug) continue
    const lastmod = post.published_at ? `<lastmod>${xml(String(post.published_at).slice(0, 10))}</lastmod>` : ''
    urls.push(`  <url><loc>${xml(`${SITE_URL}/article/${encodeURIComponent(post.slug)}`)}</loc>${lastmod}</url>`)
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}
