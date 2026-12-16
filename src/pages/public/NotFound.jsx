import { Link } from 'react-router-dom'
import Seo from '../../seo/Seo'

// Rendered for unknown URLs. The server sends it with HTTP 404 (entry-server
// marks the render as not found) so search engines drop the URL instead of
// indexing a soft 404.
export default function NotFound() {
  return (
    <section style={{ padding: '140px 24px 100px', textAlign: 'center' }}>
      <Seo
        title="Page not found | Tunefry"
        description="The page you are looking for does not exist or has moved."
        robots="noindex, follow"
        notFound
      />
      <div style={{ fontFamily: 'var(--font-d)', fontSize: 64, fontWeight: 800, color: 'var(--or)', lineHeight: 1 }}>404</div>
      <h1 style={{ fontFamily: 'var(--font-d)', fontSize: 28, margin: '16px 0 10px' }}>This page doesn&apos;t exist</h1>
      <p style={{ color: 'var(--t2)', fontSize: 15, marginBottom: 28 }}>
        The link may be broken, or the page may have moved.
      </p>
      <div style={{ display: 'inline-flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link to="/" className="btn-read">Go to the homepage &rarr;</Link>
        <Link to="/daily-public" className="btn-read">Read Tunefry Daily &rarr;</Link>
      </div>
    </section>
  )
}
