import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Seo from '../../seo/Seo'
import { getReview, getReviews } from '../../lib/reviews'
import { useInitialData } from '../../ssr/InitialData'
import SpotifyEmbed from '../../components/SpotifyEmbed'
import { initials, reviewH1, reviewLead, reviewPath, reviewSeo } from '../../seo/reviewSeo'
import '../../styles/reviews.css'

function formatDate(iso) {
  if (!iso) return ''
  // Fixed time zone so the server and the browser print the same date (hydration).
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
}

const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
)

export default function ReviewPage() {
  const { slug } = useParams()
  const ssr = useInitialData('review')
  const ssrHit = ssr && ssr.slug === slug ? ssr : null
  const [review, setReview] = useState(ssrHit ? ssrHit.review : undefined) // undefined = loading, null = not found
  const [more, setMore] = useState(ssrHit ? ssrHit.more : [])
  const [landscape, setLandscape] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    if (ssrHit) return
    let cancelled = false
    setReview(undefined)
    getReview(slug)
      .then((r) => { if (!cancelled) setReview(r) })
      .catch(() => { if (!cancelled) setReview(null) })
    getReviews()
      .then((list) => { if (!cancelled) setMore((list || []).filter((r) => r.slug !== slug).slice(0, 6)) })
      .catch(() => {})
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])

  if (review === undefined) return <div className="rvp-status">Loading review…</div>

  if (review === null) {
    return (
      <div className="rvp-status">
        <Seo title="Review not found | Tunefry" description="This artist review could not be found." robots="noindex, follow" notFound />
        <p style={{ marginBottom: 16 }}>This review couldn&apos;t be found.</p>
        <Link to="/reviews" className="btn-read">See all Tunefry reviews &rarr;</Link>
      </div>
    )
  }

  const r = review
  const name = r.artist_name || 'Artist'
  const isVideo = r.kind === 'showcase' && r.video_url
  const metaLine = [r.genre, r.city].filter(Boolean).join(' · ') || r.role
  const stars = Math.max(0, Math.min(5, Number(r.rating) || 0))

  return (
    <article className="rvp">
      <Seo {...reviewSeo(r)} />

      <nav className="rvp-crumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to="/reviews">Reviews</Link> / <span>{name}</span>
      </nav>

      <div className="rvp-eyebrow">{isVideo ? 'Video review' : 'Artist review'}</div>
      <h1 className="rvp-h1">{reviewH1(r)}</h1>
      <p className="rvp-lead">
        {reviewLead(r)} talks about distributing music with Tunefry
        {r.track_name ? <>, including their release <strong>{r.track_name}</strong></> : null}.
      </p>

      <div className="rvp-grid">
        <div>
          {isVideo ? (
            <video
              className={`rvp-video${landscape ? ' landscape' : ''}`}
              src={r.video_url}
              poster={r.cover_image_url || undefined}
              controls
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => setLandscape(e.currentTarget.videoWidth > e.currentTarget.videoHeight)}
              aria-label={`${name} – Tunefry review video`}
            />
          ) : null}
          {r.review_text && (
            <blockquote className="rvp-quote" style={isVideo ? { marginTop: 24 } : undefined}>
              <span className="rvp-quote-mark" aria-hidden="true">&ldquo;</span>
              {r.review_text}
            </blockquote>
          )}
        </div>

        <aside className="rvp-side">
          <div className="rvp-artist">
            {r.artist_image_url && !imgFailed ? (
              <img className="rvp-artist-img" src={r.artist_image_url} alt={`${name} Spotify profile photo`} width="64" height="64" onError={() => setImgFailed(true)} />
            ) : r.cover_image_url ? (
              <img className="rvp-artist-img" src={r.cover_image_url} alt={r.track_name ? `${r.track_name} cover art by ${name}` : name} width="64" height="64" />
            ) : (
              <div className="rvp-artist-initials" aria-hidden="true">{initials(name)}</div>
            )}
            <div>
              {r.artist_spotify_url ? (
                <a className="rvp-artist-name" href={r.artist_spotify_url} target="_blank" rel="noopener noreferrer">{name}</a>
              ) : (
                <div className="rvp-artist-name">{name}</div>
              )}
              {metaLine && <div className="rvp-artist-meta">{metaLine}</div>}
            </div>
          </div>

          {(stars > 0 || r.published_at) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {stars > 0 && (
                <div className="rvp-stars" role="img" aria-label={`${stars} out of 5 stars`}>
                  {Array.from({ length: stars }, (_, i) => <Star key={i} />)}
                </div>
              )}
              {r.published_at && <time className="rvp-date" dateTime={r.published_at}>{formatDate(r.published_at)}</time>}
            </div>
          )}

          {r.track_spotify_url && <SpotifyEmbed url={r.track_spotify_url} height={152} title={`${r.track_name || 'Track'} by ${name} on Spotify`} />}

          <div className="rvp-cta">
            <h2>Release your music with Tunefry</h2>
            <p>Distribute to Spotify, JioSaavn, Apple Music and 100+ platforms. Start free, or keep 100% of your royalties from ₹1,599 a year.</p>
            <Link to="/signup">Start free &rarr;</Link>
          </div>
        </aside>
      </div>

      {more.length > 0 && (
        <section className="rvp-more">
          <h2 className="rv-h2">More Tunefry reviews from artists</h2>
          <p className="rv-sub"><Link to="/reviews" style={{ color: 'var(--or)' }}>See all reviews &rarr;</Link></p>
          <div className="rvp-more-grid">
            {more.map((m) => (
              <Link key={m.slug} to={reviewPath(m.slug)} className="rvp-more-card">
                {m.cover_image_url || m.artist_image_url ? (
                  <img src={m.cover_image_url || m.artist_image_url} alt="" width="48" height="48" loading="lazy" />
                ) : (
                  <div className="rvp-more-ph" />
                )}
                <div>
                  <div className="rvp-more-name">{m.artist_name}</div>
                  <div className="rvp-more-sub">{m.kind === 'showcase' ? 'Video review' : 'Artist review'}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}
