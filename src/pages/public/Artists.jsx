import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getReviews } from '../../lib/reviews'
import { useInitialData } from '../../ssr/InitialData'
import ArtistFlipCard from '../../components/ArtistFlipCard'
import { getSiteNumbers, splitHeadline, DEFAULT_SITE_NUMBERS } from '../../lib/home'

// Placeholders until the first showcase review is published from Secret Panel.
const PLACEHOLDERS = [
  { genre: 'Pop', city: 'Mumbai', grad: 'linear-gradient(135deg,#1a0a2e,#16213e)', overlay: 'linear-gradient(135deg,rgba(255,107,0,0.3),rgba(139,92,246,0.3))' },
  { genre: 'Folk', city: 'Delhi', grad: 'linear-gradient(135deg,#0d1f0d,#1a3a1a)', overlay: 'linear-gradient(135deg,rgba(45,202,114,0.3),rgba(6,182,212,0.3))' },
  { genre: 'Hip-Hop', city: 'Bengaluru', grad: 'linear-gradient(135deg,#1f0a0a,#3a1a1a)', overlay: 'linear-gradient(135deg,rgba(239,68,68,0.3),rgba(255,107,0,0.3))' },
  { genre: 'Electronic', city: 'Pune', grad: 'linear-gradient(135deg,#0a1a2e,#0a0a3a)', overlay: 'linear-gradient(135deg,rgba(59,130,246,0.3),rgba(168,85,247,0.3))' },
  { genre: 'Punjabi', city: 'Chandigarh', grad: 'linear-gradient(135deg,#1a1500,#2e2200)', overlay: 'linear-gradient(135deg,rgba(234,179,8,0.3),rgba(255,107,0,0.3))' },
  { genre: 'R&B', city: 'Chennai', grad: 'linear-gradient(135deg,#0f0a1a,#1a0f2e)', overlay: 'linear-gradient(135deg,rgba(236,72,153,0.3),rgba(139,92,246,0.3))' },
]

const DELAYS = ['', ' au-d1', ' au-d2', ' au-d3']

export default function Artists() {
  const ssr = useInitialData('artists')
  const [reviews, setReviews] = useState(Array.isArray(ssr) ? ssr : null)
  const [activeFilter, setActiveFilter] = useState('All')
  // Same admin-set numbers as the home page, so the two never disagree.
  const ssrHome = useInitialData('home')
  const [nums, setNums] = useState({ ...DEFAULT_SITE_NUMBERS, ...(ssrHome?.site_numbers || {}) })
  useEffect(() => {
    if (ssrHome) return
    getSiteNumbers().then(setNums)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [artNum, artSuffix] = splitHeadline(nums.artists)
  const [platNum, platSuffix] = splitHeadline(nums.platforms)

  useEffect(() => {
    if (Array.isArray(ssr)) return
    getReviews('showcase').then(setReviews).catch(() => setReviews([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cards = reviews && reviews.length > 0 ? reviews : PLACEHOLDERS
  const isLive = Boolean(reviews && reviews.length > 0)

  const filters = useMemo(() => {
    const seen = []
    for (const c of cards) if (c.genre && !seen.includes(c.genre)) seen.push(c.genre)
    return ['All', ...seen]
  }, [cards])

  const visible = cards.filter((c) => activeFilter === 'All' || c.genre === activeFilter)
  const genreCount = filters.length - 1

  return (
    <>
      <section className="pg-hero">
        <div className="pg-hero-grid"></div>
        <div className="pg-hero-glow"></div>
        <div className="pg-hero-inner">
          <div className="pg-eyebrow au"><span className="pg-eyebrow-dot"></span>Tunefry Family</div>
          <h1 className="au au-d1">Meet the <em>Artists</em></h1>
          <p className="pg-hero-sub au au-d2">Independent artists across India and beyond — distributed, promoted, and growing on Tunefry. Hover or tap any card to hear their story.</p>
          <div className="pg-stats au au-d3">
            <div className="pg-stat"><span className="pg-stat-val"><span>{artNum}</span>{artSuffix}</span><span className="pg-stat-lbl">Artists</span></div>
            <div className="pg-stat"><span className="pg-stat-val"><span>{platNum}</span>{platSuffix}</span><span className="pg-stat-lbl">Platforms</span></div>
            {isLive && (
              <div className="pg-stat"><span className="pg-stat-val"><span>{cards.length}</span></span><span className="pg-stat-lbl">{cards.length === 1 ? 'Video Review' : 'Video Reviews'}</span></div>
            )}
            {genreCount > 0 && (
              <div className="pg-stat"><span className="pg-stat-val"><span>{genreCount}</span></span><span className="pg-stat-lbl">{genreCount === 1 ? 'Genre' : 'Genres'}</span></div>
            )}
          </div>
        </div>
      </section>

      <div className="filter-bar au">
        {filters.map((f) => (
          <button key={f} className={`filter-btn${activeFilter === f ? ' active' : ''}`} onClick={() => setActiveFilter(f)}>
            {f}
          </button>
        ))}
        <span className="filter-count"><span>{visible.length}</span> {visible.length === 1 ? 'artist' : 'artists'}</span>
      </div>

      <section className="artists-section">
        <div className="artists-inner">
          <div className="ag-grid">
            {visible.map((card, i) => (
              <ArtistFlipCard
                key={card.slug || `${card.genre}-${i}`}
                review={card}
                className={`ag-card au${DELAYS[i % DELAYS.length]}`}
                grad={card.grad}
                overlay={card.overlay}
              />
            ))}

            {visible.length === 0 && (
              <div className="ag-empty" style={{ display: 'block' }}>
                <div className="ag-empty-icon">&#127925;</div>
                <p>No artists found for this genre yet.<br />More coming soon!</p>
              </div>
            )}
          </div>
          {isLive && (
            <p style={{ textAlign: 'center', marginTop: 32 }}>
              <Link to="/reviews" className="ac-view-all">Read every Tunefry review <span>&#8594;</span></Link>
            </p>
          )}
        </div>
      </section>

      <section className="cta-band">
        <div className="cta-glow"></div>
        <div className="au">
          <h2>Are You an <em>Artist?</em></h2>
          <p>Join the Tunefry family. Distribute your music to 100+ platforms, keep up to 100% of your royalties, and grow your audience.</p>
          <div className="cta-actions">
            <Link to="/signup" className="btn-hero">Join Tunefry Free</Link>
            <Link to="/pricing" className="btn-hero-outline">View Plans</Link>
          </div>
        </div>
      </section>
    </>
  )
}
