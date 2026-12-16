// Vercel Node function: /sitemap.xml — the static public routes plus every
// published Tunefry Daily article, read live from the blog API.
import { SITEMAP_STATIC_ROUTES, buildSitemap, fetchAllPosts } from '../server/sitemap.js'

export default async function handler(req, res) {
  let posts = []
  try {
    posts = await fetchAllPosts()
  } catch (err) {
    console.error('[sitemap] blog fetch failed', err)
  }
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  // Shorter cache when the article list could not be loaded.
  res.setHeader(
    'Cache-Control',
    posts.length ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' : 'public, max-age=0, s-maxage=60',
  )
  res.end(buildSitemap(SITEMAP_STATIC_ROUTES, posts))
}
