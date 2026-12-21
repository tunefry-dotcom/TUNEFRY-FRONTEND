import { Link } from 'react-router-dom'

// Every fact here already appears elsewhere on the site (home "About Tunefry",
// footer, Contact, Privacy). Do not add claims that are not backed by the product.
const SERVICES = [
  { to: '/distribution', title: 'Music distribution', desc: 'Release singles and albums to 100+ streaming platforms, including Spotify, Apple Music, YouTube Music and JioSaavn.' },
  { to: '/playlist-pitching', title: 'Playlist pitching', desc: 'Pitch your release for editorial and curated playlists.' },
  { to: '/content-id', title: 'Content ID', desc: 'Protect your music on YouTube and track unauthorised use of your songs.' },
  { to: '/callertune', title: 'Caller tunes', desc: 'Put your songs on caller tune (CRBT) services across Indian telecom networks.' },
  { to: '/song-transfer', title: 'Song transfer', desc: 'Move your catalogue from another distributor without taking your tracks offline.' },
]

const sectionStyle = { maxWidth: '920px', margin: '0 auto', padding: '56px 24px 0' }
const bodyStyle = { fontSize: '15px', color: 'var(--t2)', lineHeight: 1.85, fontWeight: 300, marginBottom: '16px' }

export default function About() {
  return (
    <div className="contact-page">
      <section className="contact-hero">
        <div className="au vis">
          <h1>About <em>Tunefry</em></h1>
          <p>Music distribution built for independent artists and labels in India.</p>
        </div>
      </section>

      <div style={sectionStyle}>
        <h2 className="sec-title">Who we are</h2>
        <p style={bodyStyle}>
          Tunefry is run by Tunefry Artist Services Pvt. Ltd., based in Delhi and founded in 2020. We help independent artists and record
          labels release their music on 100+ streaming platforms worldwide, and keep track of how it performs.
        </p>
        <p style={bodyStyle}>
          Artists can start on a free plan. Our paid plans charge a flat yearly fee, and on the Single Artist, Double Artist and Label
          plans every rupee your music earns on streaming platforms goes to you. Plan details and royalty rates for each plan are on the{' '}
          <Link to="/pricing" style={{ color: 'var(--or)' }}>pricing page</Link>.
        </p>
      </div>

      <div style={sectionStyle}>
        <h2 className="sec-title">What we do</h2>
        <div style={{ display: 'grid', gap: '14px', marginTop: '20px' }}>
          {SERVICES.map((s) => (
            <Link
              key={s.to}
              to={s.to}
              style={{ display: 'block', padding: '18px 20px', background: 'var(--s1)', border: '0.5px solid var(--bd)', borderRadius: '14px' }}
            >
              <div style={{ fontFamily: 'var(--font-d)', fontSize: '16px', fontWeight: 700, color: 'var(--t1)', marginBottom: '6px' }}>{s.title}</div>
              <div style={{ fontSize: '14px', color: 'var(--t2)', lineHeight: 1.7 }}>{s.desc}</div>
            </Link>
          ))}
        </div>
      </div>

      <div style={{ ...sectionStyle, paddingBottom: '72px' }}>
        <h2 className="sec-title">Get in touch</h2>
        <p style={bodyStyle}>
          Email <a href="mailto:support@tunefry.com" style={{ color: 'var(--or)' }}>support@tunefry.com</a> or call{' '}
          <a href="tel:+917428028995" style={{ color: 'var(--or)' }}>+91 7428028995</a>. Our office is at j57, Paryavaran complex, Saket,
          Delhi 110030. You can also use the <Link to="/contact" style={{ color: 'var(--or)' }}>contact form</Link>.
        </p>
        <p style={bodyStyle}>
          Read our <Link to="/terms" style={{ color: 'var(--or)' }}>Terms of Service</Link>,{' '}
          <Link to="/privacy" style={{ color: 'var(--or)' }}>Privacy Policy</Link> and{' '}
          <Link to="/refund" style={{ color: 'var(--or)' }}>Refund Policy</Link>.
        </p>
      </div>
    </div>
  )
}
