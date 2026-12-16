import { useState } from 'react'
import { Link } from 'react-router-dom'
import { initials, reviewPath } from '../seo/reviewSeo'

const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
)

/**
 * "Trusted by thousands" card. The artist's name links to their Spotify
 * profile; the photo is their Spotify profile picture (initials fallback).
 * Uses the existing .testi-* styles from home-page.css / reviews.css.
 */
export default function QuoteCard({ review: r, className = '' }) {
  const [imgFailed, setImgFailed] = useState(false)
  const name = r.artist_name || 'Tunefry Artist'
  const stars = Math.max(0, Math.min(5, Number(r.rating) || 0))
  const showImg = r.artist_image_url && !imgFailed

  return (
    <figure className={`testi-card ${className}`}>
      {stars > 0 && (
        <div className="testi-stars" role="img" aria-label={`${stars} out of 5 stars`}>
          {Array.from({ length: stars }, (_, i) => <Star key={i} />)}
        </div>
      )}
      <blockquote className="testi-text">&ldquo;{r.review_text}&rdquo;</blockquote>
      <figcaption className="testi-author">
        {showImg ? (
          <img
            className="testi-avatar testi-avatar-img"
            src={r.artist_image_url}
            alt={`${name} Spotify profile photo`}
            width="40"
            height="40"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="testi-avatar" aria-hidden="true">{initials(name)}</div>
        )}
        <div>
          {r.artist_spotify_url ? (
            <a className="testi-name testi-name-link" href={r.artist_spotify_url} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          ) : (
            <div className="testi-name">{name}</div>
          )}
          {r.role && <div className="testi-role">{r.role}</div>}
          {r.slug && (
            <Link to={reviewPath(r.slug)} className="testi-more">Read review &rarr;</Link>
          )}
        </div>
      </figcaption>
    </figure>
  )
}
