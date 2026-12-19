import { useState, useEffect } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import RevenueChart from '../components/charts/RevenueChart'
import StreamsChart from '../components/charts/StreamsChart'
import PlatformChart, { PLATFORM_COLORS } from '../components/charts/PlatformChart'
import { getSongEarnings, getTrackEarnings } from '../lib/earnings'
import { byPeriod, periodLabel } from '../lib/months'

const fmtNum = (n) => (Number(n) || 0).toLocaleString('en-IN')
const fmtRs = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function ReleaseDetail() {
  const { submissionId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  // /releases/:submissionId (from Your Releases) or /stats/track?title= (from Your Tracks).
  const trackTitle = submissionId ? null : searchParams.get('title')
  const backTo = trackTitle != null ? '/stats' : '/releases'
  const backLabel = trackTitle != null ? '← Stats & Revenue' : '← Your Releases'
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(false)
    const req = trackTitle != null ? getTrackEarnings(trackTitle) : getSongEarnings(submissionId)
    req
      .then((d) => { if (alive) setDetail(d) })
      .catch(() => { if (alive) setError(true) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [submissionId, trackTitle])

  const monthly = detail?.monthly || []
  const platforms = detail?.platforms || []
  const hasData = monthly.length > 0 || platforms.length > 0

  const totalStreams = detail?.total_streams ?? monthly.reduce((s, m) => s + (Number(m.streams) || 0), 0)
  const totalRevenue = detail?.total_revenue ?? monthly.reduce((s, m) => s + (Number(m.revenue) || 0), 0)
  const maxPlatformStreams = platforms.reduce((m, p) => Math.max(m, Number(p.streams) || 0), 0) || 1
  const totalPlatformStreams = platforms.reduce((s, p) => s + (Number(p.streams) || 0), 0)

  return (
    <>
      <div className="page-label animate-in">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3v18h18"/><path d="M7 16l4-8 4 4 6-8"/></svg>
        Analytics
      </div>

      <div className="page-header animate-in animate-in-delay-1">
        <div>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => navigate(backTo)}
            style={{ marginBottom: 10, fontSize: 13, padding: '4px 10px' }}
          >
            {backLabel}
          </button>
          <h1 className="page-title">
            {loading ? '…' : (detail?.song_title || 'Release Detail')}
          </h1>
        </div>
      </div>

      {loading && (
        <div className="glass-card chart-card animate-in" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
          Loading stats…
        </div>
      )}

      {!loading && (error || !hasData) && (
        <div className="glass-card chart-card animate-in animate-in-delay-2" style={{ textAlign: 'center', padding: '3rem' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ width: 40, height: 40, color: 'var(--text-muted)', marginBottom: 16 }}><path d="M3 3v18h18"/><path d="M7 16l4-8 4 4 6-8"/></svg>
          {!error && detail?.reason === 'no_match' ? (
            <>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
                Stats for this release aren&rsquo;t linked yet
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: 13, maxWidth: 460, margin: '0 auto' }}>
                This release is live, but we couldn&rsquo;t tie any reported streams to its title. Your earnings are
                safe &mdash; every stream is counted on the{' '}
                <Link to="/stats" style={{ color: 'var(--accent)' }}>Stats &amp; Revenue</Link> page under Your Tracks.
              </p>
            </>
          ) : (
            <>
              <p style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
                {error ? 'Could not load stats' : 'No stream data yet'}
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                {error
                  ? 'Please refresh the page in a moment.'
                  : 'Stats will appear here once this release goes live and starts streaming on platforms.'}
              </p>
            </>
          )}
        </div>
      )}

      {!loading && !error && hasData && (
        <>
          {/* Mini Stats */}
          <div className="stats-grid-2 animate-in animate-in-delay-2" style={{ isolation: 'isolate' }}>
            <div className="glass-card mini-stat-card">
              <div className="mini-stat-label">Total Streams</div>
              <div className="mini-stat-value">{fmtNum(totalStreams)}</div>
              <div className="mini-stat-change" style={{ color: 'var(--text-muted)', fontSize: 12 }}>All time</div>
            </div>
            <div className="glass-card mini-stat-card">
              <div className="mini-stat-label">Total Revenue</div>
              <div className="mini-stat-value" style={{ color: 'var(--accent)' }}>{fmtRs(totalRevenue)}</div>
              <div className="mini-stat-change" style={{ color: 'var(--text-muted)', fontSize: 12 }}>All time</div>
            </div>
          </div>

          {/* Revenue Chart */}
          <RevenueChart monthly={monthly} />

          {/* Two-col: Streams + Platform */}
          <div className="two-col">
            <StreamsChart monthly={monthly} />

            <div className="chart-card glass-card animate-in animate-in-delay-5">
              <div className="chart-header">
                <div>
                  <p className="chart-title">Platform Split</p>
                  <p className="chart-subtitle">Streams by platform</p>
                </div>
              </div>
              {platforms.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: '1rem 0' }}>No platform data yet.</div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
                  <div className="chart-canvas-wrap" style={{ width: 180, height: 180, flexShrink: 0 }}>
                    <PlatformChart platforms={platforms} hideList />
                  </div>
                  <ul style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14, listStyle: 'none', margin: 0, padding: 0 }}>
                    {platforms.map((p) => (
                      <li key={p.platform_group}>
                        {/* name left, revenue right — neither can wrap into the other */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, fontSize: 13, marginBottom: 6 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                            <span style={{ width: 10, height: 10, borderRadius: '50%', background: PLATFORM_COLORS[p.platform_group] ?? '#555', flexShrink: 0 }} />
                            <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{p.platform_group}</span>
                          </span>
                          <span style={{ color: 'var(--accent)', fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}>{fmtRs(p.revenue)}</span>
                        </div>
                        <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 100 }}>
                          <div style={{ width: `${Math.max(3, (Number(p.streams) / maxPlatformStreams) * 100)}%`, height: '100%', background: `linear-gradient(90deg,#FF9A60,var(--accent))`, borderRadius: 100 }} />
                        </div>
                        <div style={{ marginTop: 5, fontSize: 12, color: 'var(--text-muted)' }}>
                          {fmtNum(p.streams)} streams · {totalPlatformStreams ? Math.round((Number(p.streams) / totalPlatformStreams) * 100) : 0}%
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Monthly breakdown table */}
          {monthly.length > 0 && (
            <div className="glass-card chart-card animate-in animate-in-delay-6">
              <div className="chart-header">
                <div>
                  <p className="chart-title">Monthly Breakdown</p>
                  <p className="chart-subtitle">Streams &amp; revenue per month</p>
                </div>
              </div>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Month</th><th>Streams</th><th>Revenue</th></tr>
                  </thead>
                  <tbody>
                    {[...monthly]
                      .sort((a, b) => byPeriod(b, a))
                      .map((m, i) => (
                        <tr key={i}>
                          <td style={{ color: 'var(--text-secondary)' }}>
                            {periodLabel(m)}
                          </td>
                          <td style={{ fontWeight: 600 }}>{fmtNum(m.streams)}</td>
                          <td style={{ fontWeight: 600, color: 'var(--accent)' }}>{fmtRs(m.revenue)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  )
}
