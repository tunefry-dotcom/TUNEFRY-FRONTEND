// "Check before saving" panel for a royalty Excel upload (Earnings Editor).
// `data` is the response of POST /admin/song-stats/import with preview=true.
const rs = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const num = (n) => Number(n || 0).toLocaleString('en-IN')

const btn = { padding: '.5rem 1.1rem', borderRadius: 8, fontSize: '.83rem', fontWeight: 600, cursor: 'pointer' }
const muted = { color: '#9ca3af', fontSize: '.82rem', lineHeight: 1.6 }
const cell = { padding: '.4rem .6rem', textAlign: 'left', whiteSpace: 'nowrap' }

export default function ImportPreview({ data, fileName, busy, onSave, onCancel }) {
  const { file, changed, not_in_file: missing, balance_before: before, balance_after: after } = data
  // The saved balance can lag behind the rows if an earlier upload was cut off; saving again fixes it.
  const balanceMoves = before.available_balance !== after.available_balance || before.total_earned !== after.total_earned
  const nothingToDo = data.already_uploaded && !balanceMoves

  const title = nothingToDo ? 'Already uploaded. Nothing to change.'
    : data.already_uploaded ? 'Already uploaded, but the balance needs a refresh.'
      : data.rows_changed ? `${data.rows_changed} saved row(s) have different amounts in this file`
        : 'Check before saving'
  const saveLabel = data.already_uploaded ? 'Refresh balance' : data.rows_changed ? 'Replace and save' : 'Save'

  return (
    <div role="region" aria-label="Upload preview" style={{ background: '#111', border: `1px solid ${data.rows_changed ? 'rgba(234,179,8,.4)' : '#2a2a2a'}`, borderRadius: 10, padding: '1rem 1.25rem', marginBottom: '1rem' }}>
      <div style={{ color: '#f0f0f0', fontWeight: 600, fontSize: '.95rem', marginBottom: 6 }}>{title}</div>
      <div style={{ ...muted, overflowWrap: 'anywhere' }}>
        {fileName} · {data.months.join(', ')} · {num(file.streams)} streams · {rs(file.revenue)} at 1 USD = ₹{data.usd_to_inr}
      </div>
      <div style={muted}>{data.rows_new} new · {data.rows_changed} different · {data.rows_same} already saved</div>

      {data.warnings.map((w) => <div key={w} style={{ color: '#fbbf24', fontSize: '.82rem', marginTop: 8 }}>⚠ {w}</div>)}

      {changed.length > 0 && (
        <div style={{ maxHeight: 260, overflow: 'auto', margin: '.75rem 0', border: '1px solid #1e1e1e', borderRadius: 8 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.8rem', color: '#d1d5db' }}>
            <thead><tr style={{ color: '#9ca3af' }}>{['Song', 'Platform', 'Month', 'Streams', 'Saved', 'In this file'].map((h) => <th key={h} style={{ ...cell, fontWeight: 600 }}>{h}</th>)}</tr></thead>
            <tbody>
              {changed.map((c) => (
                <tr key={[c.song_title, c.platform, c.month, c.year].join('|')} style={{ borderTop: '1px solid #1e1e1e' }}>
                  <td style={cell}>{c.song_title}</td>
                  <td style={cell}>{c.platform}</td>
                  <td style={cell}>{c.month} {c.year}</td>
                  <td style={cell}>{num(c.old_streams)} → {num(c.streams)}</td>
                  <td style={cell}>{rs(c.old_revenue)}</td>
                  <td style={{ ...cell, color: '#fbbf24' }}>{rs(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.rows_changed > changed.length && <div style={{ ...muted, padding: '.4rem .6rem' }}>and {data.rows_changed - changed.length} more</div>}
        </div>
      )}

      {missing.rows > 0 && (
        <details style={{ ...muted, marginTop: 6 }}>
          <summary style={{ cursor: 'pointer' }}>{missing.rows} row(s) saved for these months are not in this file ({rs(missing.revenue)}). They will be kept.</summary>
          {missing.songs.join(', ')}
        </details>
      )}

      {!nothingToDo && (
        <div style={{ color: '#d1d5db', fontSize: '.88rem', marginTop: 10 }}>
          Available balance: {rs(before.available_balance)} → <strong style={{ color: '#ff8a4c' }}>{rs(after.available_balance)}</strong>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        {!nothingToDo && (
          <button onClick={onSave} disabled={busy} style={{ ...btn, border: 'none', background: '#ff6b2b', color: '#fff', opacity: busy ? .6 : 1 }}>
            {busy ? 'Saving…' : saveLabel}
          </button>
        )}
        <button onClick={onCancel} disabled={busy} style={{ ...btn, border: '1px solid #2a2a2a', background: 'transparent', color: '#9ca3af' }}>
          {nothingToDo ? 'Close' : 'Cancel'}
        </button>
      </div>
    </div>
  )
}
