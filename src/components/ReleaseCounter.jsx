import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import '../styles/plan-gate.css'

// Free plan only: how many of the capped releases are left. Renders nothing on paid plans.
export default function ReleaseCounter() {
  const { user } = useAuth()
  const left = user?.releasesRemaining
  if (left == null) return null
  const total = user.maxReleases

  return (
    <div className={`release-counter${left <= 3 ? ' low' : ''}`}>
      <span><strong>{left} of {total}</strong> free releases left</span>
      <Link to="/plan">Upgrade for unlimited &rarr;</Link>
    </div>
  )
}
