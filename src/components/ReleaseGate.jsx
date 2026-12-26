import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePricing } from '../lib/usePricing'
import ReleaseCounter from './ReleaseCounter'
import '../styles/plan-gate.css'

// Guards an upload form against the Free plan's release cap. The server enforces
// it; this just stops an artist filling in a long form only to be refused.
export default function ReleaseGate({ children }) {
  const { user } = useAuth()
  // Read once: the upload that uses the last slot must keep its success screen.
  const [locked] = useState(() => !!user?.releaseLocked)

  if (locked) return <ReleasesUsedUp total={user?.maxReleases} />
  return (
    <>
      <ReleaseCounter />
      {children}
    </>
  )
}

function ReleasesUsedUp({ total }) {
  const navigate = useNavigate()
  const { priceFor } = usePricing()
  const choices = [
    { id: 'single-song', name: 'Single Song', price: priceFor('single-song', 299).price, note: 'one more release' },
    { id: 'starter', name: 'Starter', price: priceFor('starter', 999).price, note: 'per year, unlimited singles' },
  ]

  return (
    <div className="plan-gate">
      <div className="plan-gate-card glass-card">
        <div className="plan-gate-badge">Upgrade to keep releasing</div>
        <h1 className="plan-gate-title">You&rsquo;ve used all {total} free releases</h1>
        <p className="plan-gate-sub">Pick a plan to release your next song.</p>
        <div className="release-choices">
          {choices.map((c) => (
            <button key={c.id} className="release-choice" onClick={() => navigate(`/checkout?plan=${c.id}`)}>
              <strong>{c.name}</strong>
              <span className="release-price">&#8377;{c.price.toLocaleString('en-IN')}</span>
              <span>{c.note}</span>
            </button>
          ))}
        </div>
        <div className="plan-gate-actions">
          <button className="plan-gate-btn primary" onClick={() => navigate('/plan')}>See all plans</button>
          <button className="plan-gate-btn ghost" onClick={() => navigate('/dashboard')}>Back to Overview</button>
        </div>
      </div>
    </div>
  )
}
