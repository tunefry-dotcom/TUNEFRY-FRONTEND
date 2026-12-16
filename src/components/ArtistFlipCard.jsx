import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { reviewPath } from '../seo/reviewSeo'
import '../styles/reviews.css'

const DEFAULT_GRAD = 'linear-gradient(135deg,#1a0a2e,#16213e)'

/**
 * "Our Artists & Projects" card. Front: Spotify cover art, artist, genre · city.
 * Back (hover on desktop, tap on touch): the testimonial video, muted until
 * the visitor unmutes, plus a crawlable link to the artist's review page.
 *
 * `review` is a public review object (kind "showcase"). Legacy CMS cards and
 * placeholders pass the same field names (no slug/video_url) and get a static
 * back face, or a YouTube play button when `onPlayYoutube` + `yt_video_id`.
 */
export default function ArtistFlipCard({ review: r, className = '', grad, overlay, onPlayYoutube }) {
  const [hovered, setHovered] = useState(false)
  const [tapped, setTapped] = useState(false)
  const [muted, setMuted] = useState(true)
  const videoRef = useRef(null)
  const flipped = hovered || tapped
  const name = r.artist_name || 'Artist Name'
  const meta = r.genre && r.city ? `${r.genre} · ${r.city}` : r.genre || r.city || 'Genre · City'
  const hasVideo = Boolean(r.video_url)

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (flipped) {
      v.play().catch(() => { /* autoplay blocked: controls are still there */ })
    } else {
      v.pause()
      setMuted(true)
    }
  }, [flipped])

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted
  }, [muted])

  const canHover = () => typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches

  return (
    <div
      className={`afc ${className}${flipped ? ' is-flipped' : ''}`}
      onMouseEnter={() => { if (canHover()) setHovered(true) }}
      onMouseLeave={() => { setHovered(false); setTapped(false) }}
      onClick={() => setTapped((t) => !t)}
      role="group"
      aria-label={`${name}${r.genre || r.city ? `, ${meta}` : ''}. Tap to watch their Tunefry review.`}
    >
      <div className="afc-inner">
        {/* FRONT */}
        <div className="afc-face afc-front" style={{ background: grad || DEFAULT_GRAD }}>
          {overlay && <div className="afc-fill" style={{ background: overlay }} />}
          {r.cover_image_url && (
            <img
              className="afc-fill afc-img"
              src={r.cover_image_url}
              alt={r.track_name ? `${r.track_name} cover art by ${name}` : `${name}, Tunefry artist`}
              loading="lazy"
              decoding="async"
              width="640"
              height="640"
            />
          )}
          <div className="afc-fill afc-scrim" />
          <div className="afc-front-text">
            <div className="afc-name">{name}</div>
            <div className="afc-meta">{meta}</div>
          </div>
        </div>

        {/* BACK */}
        <div className="afc-face afc-back">
          <div className="afc-media" style={{ background: grad || DEFAULT_GRAD }}>
            {hasVideo ? (
              <>
                <video
                  ref={videoRef}
                  className="afc-fill afc-video"
                  src={r.video_url}
                  poster={r.cover_image_url || undefined}
                  preload="none"
                  muted
                  playsInline
                  loop
                  aria-label={`${name} – Tunefry review video`}
                />
                <button
                  type="button"
                  className="afc-sound"
                  onClick={(e) => { e.stopPropagation(); setMuted((m) => !m) }}
                  aria-label={muted ? 'Unmute video' : 'Mute video'}
                >
                  {muted ? (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14" /></svg>
                  )}
                </button>
              </>
            ) : (
              <>
                {r.cover_image_url && <img className="afc-fill afc-img" src={r.cover_image_url} alt="" loading="lazy" />}
                {onPlayYoutube && r.yt_video_id && (
                  <button
                    type="button"
                    className="afc-play"
                    onClick={(e) => { e.stopPropagation(); onPlayYoutube(r.yt_video_id) }}
                    aria-label={`Play ${name}'s testimonial`}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                  </button>
                )}
              </>
            )}
          </div>
          <div className="afc-bar">
            <div className="afc-bar-name">{name}</div>
            {r.slug ? (
              <Link to={reviewPath(r.slug)} className="afc-link" onClick={(e) => e.stopPropagation()}>
                Read {name}&rsquo;s review &rarr;
              </Link>
            ) : (
              <div className="afc-bar-sub">Watch testimonial &#9654;</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
