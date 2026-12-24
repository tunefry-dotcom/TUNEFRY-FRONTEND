import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getPostBySlug, getRelatedPosts } from '../../lib/blog'
import { API_BASE } from '../../lib/config'
import { useInitialData } from '../../ssr/InitialData'
import Seo from '../../seo/Seo'
import { SITE_URL } from '../../seo/head'
import BlogBody from '../../components/blog/BlogBody'
import AdSlot from '../../components/AdSlot'
import { AD_SLOTS } from '../../lib/ads'
import { blogImageAlt } from '../../lib/blogImage'
import '../../styles/article.css'

const CATEGORY_LABELS = {
  artist_journey: 'Artist Journey',
  song_release: 'Song Release',
  informative: 'Informative',
  success_story: 'Success Story',
}

const CATEGORY_TAG_CLASS = {
  artist_journey: 'tag-pu',
  song_release: 'tag-gr',
  informative: 'tag-or',
  success_story: 'tag-bl',
}

function formatDate(iso) {
  if (!iso) return ''
  // Fixed time zone so the server and the browser print the same date (hydration).
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

function AuthorBadge({ authorType }) {
  const isTunefry = authorType === 'tunefry'
  return <span className={`tag ${isTunefry ? 'tag-tunefry' : 'tag-artist'}`}>{isTunefry ? 'Tunefry' : 'Artist'}</span>
}

function truncate(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return clean.slice(0, clean.lastIndexOf(' ', max - 1) > 0 ? clean.lastIndexOf(' ', max - 1) : max - 1) + '…'
}

function heroAlt(post) {
  return post.image_alt || blogImageAlt(post.author_name, post.title)
}

function articleSeo(post, slug) {
  const path = `/article/${slug}`
  const url = `${SITE_URL}${path}`
  const image = post.cover_image_keys?.[0] || post.cover_image_key
  const imageUrl = image ? `${API_BASE}/blog/assets/${image}` : undefined
  const isTunefry = post.author_type === 'tunefry'
  // The admin-written meta description wins; the excerpt is already markdown-free.
  const description = truncate(post.meta_description || post.excerpt || post.body, 160)
  const modified = post.updated_at && post.published_at && post.updated_at > post.published_at ? post.updated_at : post.published_at
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: truncate(post.title, 110),
        description,
        ...(imageUrl ? { image: [{ '@type': 'ImageObject', url: imageUrl, caption: heroAlt(post) }] } : {}),
        ...(post.published_at ? { datePublished: post.published_at, dateModified: modified } : {}),
        ...(post.focus_keyword ? { keywords: post.focus_keyword } : {}),
        ...(CATEGORY_LABELS[post.category] ? { articleSection: CATEGORY_LABELS[post.category] } : {}),
        author: {
          '@type': isTunefry ? 'Organization' : 'Person',
          name: post.author_name || (isTunefry ? 'Tunefry Team' : 'Tunefry Artist'),
        },
        publisher: { '@id': `${SITE_URL}/#organization` },
        mainEntityOfPage: url,
        inLanguage: 'en-IN',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Tunefry Daily', item: `${SITE_URL}/daily-public` },
          { '@type': 'ListItem', position: 3, name: truncate(post.title, 110), item: url },
        ],
      },
    ],
  }
  return {
    title: `${truncate(post.title, 60)} | Tunefry Daily`,
    description,
    path,
    image: imageUrl,
    type: 'article',
    jsonLd,
  }
}

export default function Article() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [progress, setProgress] = useState(0)
  // On a server-rendered visit the post (or its absence) is already loaded.
  const ssr = useInitialData('article')
  const ssrHit = ssr && ssr.slug === slug ? ssr : null
  const [post, setPost] = useState(ssrHit ? ssrHit.post : undefined) // undefined = loading, null = not found
  const [related, setRelated] = useState(ssrHit ? ssrHit.related : [])

  useEffect(() => {
    if (ssrHit) return
    let cancelled = false
    setPost(undefined)
    setRelated([])
    getPostBySlug(slug)
      .then((data) => { if (!cancelled) setPost(data) })
      .catch(() => { if (!cancelled) setPost(null) })
    return () => { cancelled = true }
  }, [slug])

  // An old URL followed in the app (the server answers these with a 301).
  useEffect(() => {
    if (post && post.slug && post.slug !== slug) navigate(`/article/${post.slug}`, { replace: true })
  }, [post, slug, navigate])

  useEffect(() => {
    if (!post || ssrHit) return
    let cancelled = false
    getRelatedPosts(slug, 6)
      .then((list) => { if (!cancelled) setRelated(Array.isArray(list) ? list : []) })
      .catch(() => { if (!cancelled) setRelated([]) })
    return () => { cancelled = true }
  }, [post, slug])

  // Scroll reveal for .au elements (matches shared public.css .au/.vis)
  useEffect(() => {
    const els = document.querySelectorAll('.pub-page .au')
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('vis')
            io.unobserve(en.target)
          }
        }),
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [post])

  // Reading progress bar
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement
      const scrollTop = doc.scrollTop || document.body.scrollTop
      const height = doc.scrollHeight - doc.clientHeight
      setProgress(height > 0 ? (scrollTop / height) * 100 : 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const shareTwitter = () => {
    const url = encodeURIComponent(window.location.href)
    const text = encodeURIComponent(document.title)
    window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, '_blank', 'noopener')
  }

  const copyLink = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(window.location.href)
  }

  if (post === undefined) {
    return <div className="au" style={{ padding: '80px 0', textAlign: 'center', color: 'var(--t3)', fontSize: 13 }}>Loading article...</div>
  }

  if (post === null) {
    return (
      <div className="au" style={{ padding: '80px 0', textAlign: 'center' }}>
        <Seo title="Article not found | Tunefry Daily" description="This article could not be found." robots="noindex, follow" notFound />
        <p style={{ color: 'var(--t3)', fontSize: 13, marginBottom: 16 }}>This article couldn't be found.</p>
        <Link to="/daily-public" className="btn-read">Back to Tunefry Daily &rarr;</Link>
      </div>
    )
  }

  const secondImageKey = post.cover_image_keys?.[1]
  const heroImageKey = post.cover_image_keys?.[0]
  const byline = post.author_name || (post.author_type === 'tunefry' ? 'Tunefry Team' : 'Artist')
  const related3 = related.slice(0, 3)
  const related6 = related.slice(3, 6)
  const inlineImage = secondImageKey ? (
    <figure className="art-inline-figure">
      <img src={`${API_BASE}/blog/assets/${secondImageKey}`} alt={`${heroAlt(post)} (2)`} loading="lazy" decoding="async" width="1200" height="675" />
    </figure>
  ) : null

  return (
    <>
      <Seo {...articleSeo(post, post.slug || slug)} />

      {/* ===================== READING PROGRESS ===================== */}
      <div className="art-progress" style={{ width: `${progress}%` }} />

      {/* ===================== BREADCRUMB ===================== */}
      <div className="breadcrumb art-breadcrumb au">
        <Link to="/daily-public">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          Tunefry Daily
        </Link>
      </div>

      {/* ===================== ARTICLE HEADER ===================== */}
      <div className="art-header au">
        <div className="art-meta-top">
          <span className={`tag ${CATEGORY_TAG_CLASS[post.category] || 'tag-or'}`}>{CATEGORY_LABELS[post.category] || post.category}</span>
          <AuthorBadge authorType={post.author_type} />
          <span className="art-sep"></span>
          <span className="art-date">{formatDate(post.published_at)}</span>
        </div>
        <h1 className="art-title">{post.title}</h1>
        <div className="art-byline">
          <div className="art-author">
            <div className="art-avatar">{byline.charAt(0).toUpperCase()}</div>
            <div>
              <div className="art-author-name">{byline}</div>
              <div className="art-author-role">{post.author_type === 'tunefry' ? 'Music Industry Insights' : 'Tunefry Artist'}</div>
            </div>
          </div>
          <div className="art-share">
            <span className="art-share-label">Share</span>
            <div className="share-btn" title="Share on Twitter" onClick={shareTwitter}>
              <svg viewBox="0 0 24 24"><path d="M4 4l11.73 16h4.27L8.27 4z" /><path d="M4 20l6.77-6.77" /><path d="M20 4l-6.77 6.77" /></svg>
            </div>
            <div className="share-btn" title="Copy link" onClick={copyLink}>
              <svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></svg>
            </div>
          </div>
        </div>
      </div>

      {/* ===================== HERO IMAGE ===================== */}
      {heroImageKey && (
        <div className="art-hero-img au">
          <figure className="art-hero-figure">
            <img
              className="art-hero-photo"
              src={`${API_BASE}/blog/assets/${heroImageKey}`}
              alt={heroAlt(post)}
              width="1200"
              height="675"
              fetchpriority="high"
              decoding="async"
            />
            {/* Brand tag over the image (CSS only: the file itself stays clean). */}
            <span className="art-hero-badge" aria-hidden="true">
              <img src="/tunefry-logo.png" alt="" width="65" height="22" />
            </span>
          </figure>
        </div>
      )}

      {/* ===================== ARTICLE WRAP ===================== */}
      <div className="art-wrap">

        {/* MAIN CONTENT */}
        <div className="art-main au">
          <div className="prose">
            <BlogBody text={post.body || ''} imageKeys={post.cover_image_keys?.slice(1)} inlineImage={inlineImage} />
          </div>
          <AdSlot key={post.slug || slug} slot={AD_SLOTS.article} />
        </div>

        {/* SIDEBAR */}
        {related3.length > 0 && (
          <div className="art-aside">
            <div className="side-block au">
              <div className="side-title">Related articles</div>
              <div className="rel-list">
                {related3.map((r) => (
                  <Link key={r.id} to={`/article/${r.slug}`} className="rel-item">
                    <div className="rel-thumb">
                      {r.cover_image_key && <img src={`${API_BASE}/blog/assets/${r.cover_image_key}`} alt={r.title} />}
                    </div>
                    <div>
                      <div className="rel-title">{r.title}</div>
                      <div className="rel-date">{formatDate(r.published_at)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================== RELATED ARTICLES ===================== */}
      {related6.length > 0 && (
        <div className="related-section">
          <div className="rel-sec-head au">More from Tunefry Daily</div>
          <div className="rel-grid au">
            {related6.map((r) => (
              <Link key={r.id} to={`/article/${r.slug}`} className="rel-card">
                <div className="rel-card-img">
                  {r.cover_image_key && <img src={`${API_BASE}/blog/assets/${r.cover_image_key}`} alt={r.title} />}
                </div>
                <div className="rel-card-body">
                  <div className="rel-card-meta">
                    <span className={`tag ${CATEGORY_TAG_CLASS[r.category] || 'tag-or'}`}>{CATEGORY_LABELS[r.category] || r.category}</span>
                    <span className="rel-card-date">{formatDate(r.published_at)}</span>
                  </div>
                  <div className="rel-card-title">{r.title}</div>
                  <div className="rel-card-foot">
                    <span>{r.author_name || (r.author_type === 'tunefry' ? 'Tunefry Team' : 'Artist')}</span>
                    <span className="rel-card-arrow">&rarr;</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
