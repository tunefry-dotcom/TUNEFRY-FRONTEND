import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Seo from '../../seo/Seo'
import { getReviews } from '../../lib/reviews'
import { useInitialData } from '../../ssr/InitialData'
import ArtistFlipCard from '../../components/ArtistFlipCard'
import QuoteCard from '../../components/QuoteCard'
import { REVIEWS_META } from '../../seo/meta'
import { reviewsIndexJsonLd } from '../../seo/reviewSeo'
import '../../styles/home-page.css'
import '../../styles/reviews.css'

export default function Reviews() {
  const ssr = useInitialData('reviewsIndex')
  const [list, setList] = useState(Array.isArray(ssr) ? ssr : undefined)

  useEffect(() => {
    if (Array.isArray(ssr)) return
    getReviews().then(setList).catch(() => setList([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const showcase = (list || []).filter((r) => r.kind === 'showcase')
  const quotes = (list || []).filter((r) => r.kind === 'quote')

  return (
    <>
      <Seo {...REVIEWS_META} jsonLd={reviewsIndexJsonLd(list || [])} />

      <section className="pg-hero">
        <div className="pg-hero-grid"></div>
        <div className="pg-hero-glow"></div>
        <div className="pg-hero-inner">
          <div className="pg-eyebrow"><span className="pg-eyebrow-dot"></span>Tunefry Reviews</div>
          <h1>What artists say about <em>Tunefry</em></h1>
          <p className="pg-hero-sub">
            Real reviews from independent artists who release their music with Tunefry: video testimonials and
            written reviews, each linked to the artist&rsquo;s Spotify profile.
          </p>
        </div>
      </section>

      <section className="rv-section">
        <div className="rv-inner">
          {list === undefined && <div className="rv-empty">Loading reviews…</div>}
          {list && list.length === 0 && <div className="rv-empty">Reviews are on their way. Check back soon.</div>}

          {showcase.length > 0 && (
            <>
              <h2 className="rv-h2">Video reviews</h2>
              <p className="rv-sub">Hover or tap a card to watch the artist&rsquo;s Tunefry review.</p>
              <div className="rv-card-grid">
                {showcase.map((r) => <ArtistFlipCard key={r.slug} review={r} />)}
              </div>
            </>
          )}

          {quotes.length > 0 && (
            <>
              <h2 className="rv-h2">Written reviews</h2>
              <p className="rv-sub">Tap an artist&rsquo;s name to open their Spotify profile.</p>
              <div className="rv-quote-grid">
                {quotes.map((r) => <QuoteCard key={r.slug} review={r} />)}
              </div>
            </>
          )}
        </div>
      </section>

      <section className="cta-band">
        <div className="cta-glow"></div>
        <div>
          <h2>Ready to release <em>your</em> music?</h2>
          <p>Distribute to 100+ platforms. Start free, or keep 100% of your royalties from ₹1,599 a year.</p>
          <div className="cta-actions">
            <Link to="/signup" className="btn-hero">Join Tunefry Free</Link>
            <Link to="/pricing" className="btn-hero-outline">View Plans</Link>
          </div>
        </div>
      </section>
    </>
  )
}
