// Server-side data loading for the routes rendered per request.
// Returns { status, data }. `data` is serialized into the page as
// window.__INITIAL_DATA__ and read by pages through useInitialData().
import { getHomeContent } from '../lib/home.js'
import { getCategories, getPosts, getPostBySlug, getRelatedPosts } from '../lib/blog.js'
import { getReview, getReviews } from '../lib/reviews.js'
import { fetchPlans } from '../lib/billing.js'
import { getReferralSettings } from '../lib/referrals.js'

export const DAILY_PER_PAGE = 12 // keep in sync with PER_PAGE in pages/public/DailyPublic.jsx

// Never let a slow backend hold the page: give up after 8s.
function withTimeout(promise, ms = 8000) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Backend timeout')), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

async function settle(promise, fallback) {
  try {
    return await withTimeout(promise)
  } catch {
    return fallback
  }
}

async function getAllPosts() {
  const first = await getPosts({ page: 1, perPage: 15 })
  let all = first.posts || []
  for (let p = 2; p <= (first.total_pages || 1); p++) {
    const next = await getPosts({ page: p, perPage: 15 })
    all = all.concat(next.posts || [])
  }
  return all
}

export async function loadRouteData(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  if (path === '/') {
    const [home, reviews, plans] = await Promise.all([
      settle(getHomeContent(), null),
      settle(getReviews(), null),
      settle(fetchPlans(), null),
    ])
    return { status: 200, data: { home, reviews, plans } }
  }

  // Prices are admin-editable and scheduled, so /pricing is rendered per request
  // (not prerendered at build). Backend down -> shipped fallback prices, 200.
  if (path === '/pricing') {
    return { status: 200, data: { plans: await settle(fetchPlans(), null) } }
  }

  // The referral % is admin-editable, so this page is rendered per request too.
  if (path === '/refer-earn-public') {
    return { status: 200, data: { referralSettings: await settle(getReferralSettings(), null) } }
  }

  if (path === '/artists') {
    // The headline "artists" number is the admin-set site number, so load home content too.
    const [artists, home] = await Promise.all([settle(getReviews('showcase'), null), settle(getHomeContent(), null)])
    return { status: 200, data: { artists, home } }
  }

  if (path === '/reviews') {
    const list = await settle(getReviews(), null)
    // Backend down → don't cache an empty review index at the edge.
    return { status: list ? 200 : 503, data: { reviewsIndex: list } }
  }

  const rv = path.match(/^\/reviews\/([^/]+)$/)
  if (rv) {
    const slug = decodeURIComponent(rv[1])
    let review = null
    let notFound = false
    try {
      review = await withTimeout(getReview(slug))
    } catch (err) {
      notFound = /404|not found/i.test(String(err?.message))
    }
    if (!review) {
      return { status: notFound ? 404 : 503, data: { review: { slug, review: null, more: [] } } }
    }
    const all = await settle(getReviews(), [])
    const more = (Array.isArray(all) ? all : []).filter((r) => r.slug !== slug).slice(0, 6)
    return { status: 200, data: { review: { slug, review, more } } }
  }

  if (path === '/daily-public') {
    const [categories, list, allPosts] = await Promise.all([
      settle(getCategories(), null),
      settle(getPosts({ page: 1, perPage: DAILY_PER_PAGE }), null),
      settle(getAllPosts(), []),
    ])
    return { status: 200, data: { daily: { categories, list, allPosts } } }
  }

  const m = path.match(/^\/article\/([^/]+)$/)
  if (m) {
    const slug = decodeURIComponent(m[1])
    let post = null
    let notFound = false
    try {
      post = await withTimeout(getPostBySlug(slug))
    } catch (err) {
      // Distinguish a missing post (404) from a backend outage (500 → don't cache).
      notFound = /404|not found/i.test(String(err?.message))
    }
    if (!post) {
      return { status: notFound ? 404 : 503, data: { article: { slug, post: null, related: [] } } }
    }
    // The admin changed this post's URL: the API resolves the old slug, we answer 301.
    if (post.slug && post.slug !== slug) {
      return { status: 301, redirect: `/article/${encodeURIComponent(post.slug)}`, data: null }
    }
    const related = await settle(getRelatedPosts(slug, 6), [])
    return { status: 200, data: { article: { slug, post, related: Array.isArray(related) ? related : [] } } }
  }

  return { status: 200, data: null }
}
