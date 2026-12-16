// Vercel Node function: /sitemap.xml — the static public routes plus every
// published Tunefry Daily article and artist review, read live from the API.
import { SITEMAP_STATIC_ROUTES, buildSitemap, fetchAllPosts, fetchAllReviews } from '../server/sitemap.js'

export default async function handler(req, res) {
  const [postsRes, reviewsRes] = await Promise.allSettled([fetchAllPosts(), fetchAllReviews()])
  const posts = postsRes.status === 'fulfilled' ? postsRes.value : []
  const reviews = reviewsRes.status === 'fulfilled' ? reviewsRes.value : []
  if (postsRes.status === 'rejected') console.error('[sitemap] blog fetch failed', postsRes.reason)
  if (reviewsRes.status === 'rejected') console.error('[sitemap] reviews fetch failed', reviewsRes.reason)
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  // Shorter cache when the article list could not be loaded.
  res.setHeader(
    'Cache-Control',
    posts.length && reviewsRes.status === 'fulfilled' ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400' : 'public, max-age=0, s-maxage=60',
  )
  res.end(buildSitemap(SITEMAP_STATIC_ROUTES, posts, reviews))
}
