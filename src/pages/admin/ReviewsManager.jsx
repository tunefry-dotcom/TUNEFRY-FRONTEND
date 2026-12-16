import { useCallback, useEffect, useState } from 'react'
import {
  AdminSessionError,
  adminCreateReview,
  adminDeleteReview,
  adminListReviews,
  adminReorderReviews,
  adminSpotifyLookup,
  adminUpdateReview,
  adminUploadReviewVideo,
  readVideoDuration,
} from '../../lib/reviews'
import { CITIES, GENRES } from '../../data/reviewOptions'

// Secret Panel → Master Home managers for artist reviews.
//   kind="showcase" → "Our Artists & Projects" flip cards (Spotify song link,
//                     genre, city, testimonial video, short quote/transcript)
//   kind="quote"    → "Trusted by thousands" cards (Spotify profile link,
//                     review text, role, optional rating)
// Each row saves on its own (they are table rows, not the home_content singleton).

const SITE = 'https://www.tunefry.com'
const VIDEO_ACCEPT = 'video/mp4,video/webm,video/quicktime,.mp4,.m4v,.webm,.mov'
const MAX_VIDEO_MB = 200

const inp = {
  background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 7,
  padding: '.5rem .75rem', color: '#f0f0f0', fontSize: '.85rem',
  outline: 'none', width: '100%', boxSizing: 'border-box',
}
const btn = {
  padding: '.45rem .9rem', borderRadius: 7, border: '1px solid #2a2a2a',
  background: 'transparent', color: '#9ca3af', fontSize: '.82rem', cursor: 'pointer', whiteSpace: 'nowrap',
}
const primaryBtn = { ...btn, border: 'none', background: 'linear-gradient(135deg,#ff6b2b,#ff4500)', color: '#fff', fontWeight: 600 }
const dangerBtn = { ...btn, border: '1px solid #7f1d1d', background: '#2d0a0a', color: '#f87171' }
const label = { color: '#666', fontSize: '.72rem', marginBottom: 4, display: 'block' }
const hint = { color: '#555', fontSize: '.75rem', margin: '4px 0 0' }

function videoExt(file) {
  const name = (file?.name || '').toLowerCase()
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.')) : ''
  if (ext === '.m4v') return '.mp4'
  if (['.mp4', '.webm', '.mov'].includes(ext)) return ext
  return { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' }[file?.type] || ''
}

function OptionField({ value, onChange, options, placeholder }) {
  const inList = !value || options.includes(value)
  const [other, setOther] = useState(!inList)
  useEffect(() => { if (value && !options.includes(value)) setOther(true) }, [value, options])
  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <select
        value={other ? '__other' : value || ''}
        onChange={(e) => {
          if (e.target.value === '__other') { setOther(true); onChange('') } else { setOther(false); onChange(e.target.value) }
        }}
        style={{ ...inp, flex: other ? '0 0 46%' : 1 }}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
        <option value="__other">Other…</option>
      </select>
      {other && <input autoFocus value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={`Type ${placeholder.toLowerCase()}`} style={inp} />}
    </div>
  )
}

function RatingField({ value, onChange }) {
  return (
    <select value={value || ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} style={inp}>
      <option value="">No stars</option>
      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
    </select>
  )
}

const emptyDraft = { spotify_url: '', artist_name: '', artist_spotify_url: '', genre: '', city: '', role: '', review_text: '', rating: 5 }

function AddForm({ kind, secret, onCreated, onUpdated, onError }) {
  const [draft, setDraft] = useState({ ...emptyDraft, rating: kind === 'quote' ? 5 : null })
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [progress, setProgress] = useState(null)
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }))
  const isShowcase = kind === 'showcase'

  const fetchPreview = async () => {
    if (!draft.spotify_url.trim()) return
    setBusy('fetch')
    try {
      const p = await adminSpotifyLookup(secret, draft.spotify_url.trim(), kind)
      setPreview(p)
      setDraft((d) => ({ ...d, artist_name: d.artist_name || p.artist_name || p.name }))
    } catch (e) {
      setPreview(null)
      onError(e)
    } finally {
      setBusy('')
    }
  }

  const pickVideo = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!videoExt(file)) return onError(new Error('Video must be MP4, WebM or MOV.'))
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) return onError(new Error(`Video must be ${MAX_VIDEO_MB} MB or smaller.`))
    setVideoFile(file)
  }

  const reset = () => {
    setDraft({ ...emptyDraft, rating: kind === 'quote' ? 5 : null })
    setPreview(null)
    setVideoFile(null)
  }

  const create = async () => {
    setBusy('create')
    let row
    try {
      row = await adminCreateReview(secret, { kind, ...draft, spotify_url: draft.spotify_url.trim() })
      onCreated(row)
    } catch (e) {
      onError(e)
      setBusy('')
      return
    }
    // The video is named after the new card's slug, so it uploads right after the draft exists.
    if (isShowcase && videoFile) {
      setBusy('video')
      setProgress(0)
      try {
        const duration = await readVideoDuration(videoFile)
        onUpdated(await adminUploadReviewVideo(secret, row.id, videoFile, duration, setProgress))
      } catch (e) {
        onError(new Error(`Card saved as a draft, but the video upload failed: ${e?.message || 'unknown error'}. Use "Upload testimonial video" on the card to retry.`))
      }
      setProgress(null)
    }
    reset()
    setBusy('')
  }

  return (
    <div style={{ background: '#121212', border: '1px dashed #2a2a2a', borderRadius: 10, padding: 14, marginTop: 10 }}>
      <div style={{ color: '#9ca3af', fontSize: '.8rem', fontWeight: 600, marginBottom: 10 }}>
        {isShowcase ? '+ New artist card' : '+ New artist review'}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          placeholder={isShowcase ? 'Spotify song link — https://open.spotify.com/track/…' : 'Spotify artist profile link — https://open.spotify.com/artist/…'}
          value={draft.spotify_url}
          onChange={(e) => { set('spotify_url', e.target.value); setPreview(null) }}
          onKeyDown={(e) => { if (e.key === 'Enter') fetchPreview() }}
          style={inp}
        />
        <button onClick={fetchPreview} disabled={busy === 'fetch' || !draft.spotify_url.trim()} style={btn}>
          {busy === 'fetch' ? 'Fetching…' : 'Fetch'}
        </button>
      </div>

      {preview && (
        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
            {preview.image_url && (
              <img src={preview.image_url} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: isShowcase ? 8 : '50%' }} />
            )}
            <div style={{ fontSize: '.82rem', color: '#9ca3af' }}>
              {isShowcase ? <>Song: <b style={{ color: '#f0f0f0' }}>{preview.name}</b><br />Artist on Spotify: {preview.artist_name || '—'}</> : <>Artist: <b style={{ color: '#f0f0f0' }}>{preview.name}</b></>}
              <div style={{ color: '#555', marginTop: 2 }}>{isShowcase ? 'Cover art becomes the card image.' : 'Spotify photo becomes the profile icon.'}</div>
            </div>
          </div>
          <ReviewFields kind={kind} values={draft} set={set} />
          {isShowcase && (
            <div style={{ marginTop: 10 }}>
              <span style={label}>Testimonial video</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <label style={{ ...btn, display: 'inline-block', opacity: busy ? 0.5 : 1, pointerEvents: busy ? 'none' : 'auto' }}>
                  <input type="file" accept={VIDEO_ACCEPT} style={{ display: 'none' }} onChange={pickVideo} />
                  {videoFile ? 'Choose a different video' : 'Choose video'}
                </label>
                {videoFile ? (
                  <span style={{ color: '#9ca3af', fontSize: '.78rem' }}>
                    <code style={{ color: '#f0f0f0' }}>{videoFile.name}</code> · {(videoFile.size / 1024 / 1024).toFixed(1)} MB
                    {!busy && <button onClick={() => setVideoFile(null)} style={{ ...btn, padding: '.2rem .5rem', marginLeft: 8 }}>Remove</button>}
                  </span>
                ) : (
                  <span style={{ color: '#555', fontSize: '.76rem' }}>MP4 recommended, up to {MAX_VIDEO_MB} MB. Saved with an SEO name like artist-name-tunefry-review.mp4.</span>
                )}
              </div>
              {progress !== null && (
                <div style={{ height: 4, background: '#222', borderRadius: 2, marginTop: 8, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.round(progress * 100)}%`, height: '100%', background: '#ff6b2b', transition: 'width .2s' }} />
                </div>
              )}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 12, alignItems: 'center' }}>
            <button onClick={create} disabled={!!busy || !draft.artist_name.trim()} style={primaryBtn}>
              {busy === 'create' ? 'Saving…' : busy === 'video' ? `Uploading video ${Math.round((progress || 0) * 100)}%…` : videoFile ? 'Create draft + upload video' : 'Create (as draft)'}
            </button>
            <span style={hint}>
              {isShowcase
                ? (videoFile ? 'Then publish it from the card below.' : 'You can also add the video later from the card below.')
                : 'Publish it from the list below.'}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

function ReviewFields({ kind, values, set }) {
  const isShowcase = kind === 'showcase'
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      <div>
        <span style={label}>Artist name</span>
        <input value={values.artist_name || ''} onChange={(e) => set('artist_name', e.target.value)} placeholder="Artist name" style={inp} maxLength={99} />
      </div>
      {isShowcase ? (
        <div>
          <span style={label}>Artist Spotify profile (optional)</span>
          <input value={values.artist_spotify_url || ''} onChange={(e) => set('artist_spotify_url', e.target.value)} placeholder="https://open.spotify.com/artist/…" style={inp} />
        </div>
      ) : (
        <div>
          <span style={label}>Role (shown under the name)</span>
          <input value={values.role || ''} onChange={(e) => set('role', e.target.value)} placeholder="e.g. Hip-Hop Artist" style={inp} maxLength={60} />
        </div>
      )}
      <div>
        <span style={label}>Genre</span>
        <OptionField value={values.genre} onChange={(v) => set('genre', v)} options={GENRES} placeholder="Genre" />
      </div>
      <div>
        <span style={label}>City</span>
        <OptionField value={values.city} onChange={(v) => set('city', v)} options={CITIES} placeholder="City" />
      </div>
      <div style={{ gridColumn: '1 / -1' }}>
        <span style={label}>{isShowcase ? 'Short quote or video transcript (needed to publish, 40+ characters)' : 'Review (needed to publish)'}</span>
        <textarea
          rows={3}
          value={values.review_text || ''}
          onChange={(e) => set('review_text', e.target.value)}
          placeholder={isShowcase ? 'What the artist says in the video, in their words. Google reads this text.' : '“Tunefry made distributing my music…”'}
          style={{ ...inp, resize: 'vertical' }}
          maxLength={2000}
        />
      </div>
      <div>
        <span style={label}>Star rating (optional)</span>
        <RatingField value={values.rating} onChange={(v) => set('rating', v)} />
      </div>
    </div>
  )
}

function ReviewRow({ row, index, total, kind, secret, onChange, onRemove, onMove, onError }) {
  const [edit, setEdit] = useState(null) // draft of editable fields while editing
  const [busy, setBusy] = useState('')
  const [progress, setProgress] = useState(null)
  const [pendingName, setPendingName] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [refetchUrl, setRefetchUrl] = useState('')
  const isShowcase = kind === 'showcase'
  const img = isShowcase ? row.cover_image_url : row.artist_image_url

  const run = async (what, fn) => {
    setBusy(what)
    try { await fn() } catch (e) { onError(e) } finally { setBusy('') }
  }

  const startEdit = () => setEdit({
    artist_name: row.artist_name, artist_spotify_url: row.artist_spotify_url, genre: row.genre, city: row.city,
    role: row.role, review_text: row.review_text, rating: row.rating,
  })

  const save = () => run('save', async () => {
    const body = { ...edit }
    if (body.rating == null) { delete body.rating; body.clear_rating = true }
    if (refetchUrl.trim()) body.spotify_url = refetchUrl.trim()
    onChange(await adminUpdateReview(secret, row.id, body))
    setEdit(null)
    setRefetchUrl('')
  })

  const togglePublish = () => run('publish', async () => {
    onChange(await adminUpdateReview(secret, row.id, { is_published: !row.is_published }))
  })

  const onVideo = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const ext = videoExt(file)
    if (!ext) return onError(new Error('Video must be MP4, WebM or MOV.'))
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) return onError(new Error(`Video must be ${MAX_VIDEO_MB} MB or smaller.`))
    setPendingName(`${row.slug}${ext}`)
    setProgress(0)
    await run('video', async () => {
      const duration = await readVideoDuration(file)
      onChange(await adminUploadReviewVideo(secret, row.id, file, duration, setProgress))
    })
    setProgress(null)
    setPendingName('')
  }

  const videoName = row.video_key ? row.video_key.split('/').pop() : ''

  return (
    <div style={{ background: '#161616', border: '1px solid #222', borderRadius: 10, padding: 14, marginBottom: 10 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        {img
          ? <img src={img} alt="" style={{ width: 56, height: 56, borderRadius: isShowcase ? 8 : '50%', objectFit: 'cover', flexShrink: 0 }} />
          : <div style={{ width: 56, height: 56, borderRadius: 8, background: '#222', flexShrink: 0 }} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <b style={{ color: '#f0f0f0', fontSize: '.92rem' }}>{row.artist_name || 'Unnamed artist'}</b>
            <span style={{
              padding: '.1rem .45rem', borderRadius: 4, fontSize: '.68rem', fontWeight: 600,
              background: row.is_published ? 'rgba(34,197,94,.12)' : 'rgba(234,179,8,.1)',
              color: row.is_published ? '#4ade80' : '#fbbf24',
              border: `1px solid ${row.is_published ? 'rgba(34,197,94,.3)' : 'rgba(234,179,8,.25)'}`,
            }}>
              {row.is_published ? 'Published' : 'Draft'}
            </span>
          </div>
          <div style={{ color: '#666', fontSize: '.76rem', marginTop: 2 }}>
            {[isShowcase ? row.track_name : row.role, row.genre, row.city].filter(Boolean).join(' · ') || '—'}
          </div>
          <div style={{ color: '#555', fontSize: '.72rem', marginTop: 4, fontFamily: 'monospace', wordBreak: 'break-all' }}>
            {row.is_published
              ? <a href={`${SITE}/reviews/${row.slug}`} target="_blank" rel="noreferrer" style={{ color: '#818cf8' }}>/reviews/{row.slug}</a>
              : <>/reviews/{row.slug}</>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <button onClick={() => onMove(index, -1)} disabled={index === 0} style={{ ...btn, padding: '.38rem .55rem' }} aria-label="Move up">↑</button>
          <button onClick={() => onMove(index, 1)} disabled={index === total - 1} style={{ ...btn, padding: '.38rem .55rem' }} aria-label="Move down">↓</button>
        </div>
      </div>

      {isShowcase && (
        <div style={{ marginTop: 12, background: '#121212', border: '1px solid #1f1f1f', borderRadius: 8, padding: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label style={{ ...btn, display: 'inline-block', opacity: busy === 'video' ? 0.5 : 1, pointerEvents: busy === 'video' ? 'none' : 'auto' }}>
              <input type="file" accept={VIDEO_ACCEPT} style={{ display: 'none' }} onChange={onVideo} />
              {row.video_key ? 'Replace testimonial video' : 'Upload testimonial video'}
            </label>
            {progress !== null ? (
              <span style={{ color: '#9ca3af', fontSize: '.78rem' }}>
                Uploading {Math.round(progress * 100)}% → <code style={{ color: '#f0f0f0' }}>{pendingName}</code>
              </span>
            ) : row.video_key ? (
              <span style={{ color: '#9ca3af', fontSize: '.78rem' }}>
                Saved as <a href={row.video_url} target="_blank" rel="noreferrer" style={{ color: '#4ade80', fontFamily: 'monospace' }}>{videoName}</a>
                {row.video_duration_s ? ` · ${row.video_duration_s}s` : ''}
              </span>
            ) : (
              <span style={{ color: '#555', fontSize: '.76rem' }}>
                Will be saved as <code>{row.slug}.mp4</code> (MP4 recommended, up to {MAX_VIDEO_MB} MB)
              </span>
            )}
          </div>
          {progress !== null && (
            <div style={{ height: 4, background: '#222', borderRadius: 2, marginTop: 8, overflow: 'hidden' }}>
              <div style={{ width: `${Math.round(progress * 100)}%`, height: '100%', background: '#ff6b2b', transition: 'width .2s' }} />
            </div>
          )}
        </div>
      )}

      {edit ? (
        <div style={{ marginTop: 12 }}>
          <ReviewFields kind={kind} values={edit} set={(k, v) => setEdit((d) => ({ ...d, [k]: v }))} />
          <div style={{ marginTop: 8 }}>
            <span style={label}>{isShowcase ? 'Change song (optional): new Spotify track link' : 'Refresh photo (optional): Spotify artist link'}</span>
            <input value={refetchUrl} onChange={(e) => setRefetchUrl(e.target.value)} placeholder={isShowcase ? row.track_spotify_url : row.artist_spotify_url} style={inp} />
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button onClick={save} disabled={busy === 'save'} style={primaryBtn}>{busy === 'save' ? 'Saving…' : 'Save changes'}</button>
            <button onClick={() => { setEdit(null); setRefetchUrl('') }} style={btn}>Cancel</button>
          </div>
        </div>
      ) : (
        row.review_text && (
          <p style={{ color: '#9ca3af', fontSize: '.8rem', fontStyle: 'italic', margin: '10px 0 0', lineHeight: 1.5 }}>
            “{row.review_text.length > 220 ? `${row.review_text.slice(0, 220)}…` : row.review_text}”
          </p>
        )
      )}

      {!edit && (
        <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <button onClick={togglePublish} disabled={busy === 'publish'} style={row.is_published ? btn : primaryBtn}>
            {busy === 'publish' ? '…' : row.is_published ? 'Unpublish' : 'Publish'}
          </button>
          <button onClick={startEdit} style={btn}>Edit</button>
          {confirmDelete ? (
            <>
              <span style={{ color: '#f87171', fontSize: '.78rem' }}>Delete this review and its files?</span>
              <button onClick={() => run('delete', async () => { await adminDeleteReview(secret, row.id); onRemove(row.id) })} disabled={busy === 'delete'} style={dangerBtn}>
                {busy === 'delete' ? 'Deleting…' : 'Yes, delete'}
              </button>
              <button onClick={() => setConfirmDelete(false)} style={btn}>Keep</button>
            </>
          ) : (
            <button onClick={() => setConfirmDelete(true)} style={dangerBtn}>Delete</button>
          )}
        </div>
      )}
    </div>
  )
}

export default function ReviewsManager({ secret, onSessionExpired, kind }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')

  const onError = useCallback((e) => {
    if (e instanceof AdminSessionError) { onSessionExpired(); return }
    setMsg(e?.message || 'Something went wrong.')
  }, [onSessionExpired])

  useEffect(() => {
    let cancelled = false
    adminListReviews(secret)
      .then((all) => { if (!cancelled) setRows(all.filter((r) => r.kind === kind)) })
      .catch((e) => { if (!cancelled) onError(e) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [secret, kind, onError])

  useEffect(() => {
    if (!msg) return undefined
    const t = setTimeout(() => setMsg(''), 6000)
    return () => clearTimeout(t)
  }, [msg])

  const replace = (row) => setRows((rs) => rs.map((r) => (r.id === row.id ? row : r)))
  const remove = (id) => setRows((rs) => rs.filter((r) => r.id !== id))

  const move = async (index, dir) => {
    const next = [...rows]
    const j = index + dir
    if (j < 0 || j >= next.length) return
    ;[next[index], next[j]] = [next[j], next[index]]
    const prev = rows
    setRows(next)
    try {
      await adminReorderReviews(secret, next.map((r) => r.id))
    } catch (e) {
      setRows(prev)
      onError(e)
    }
  }

  if (loading) return <div style={{ color: '#555', fontSize: '.85rem' }}>Loading…</div>

  return (
    <div>
      {msg && (
        <div style={{ background: '#2d0a0a', border: '1px solid #7f1d1d', color: '#fca5a5', borderRadius: 8, padding: '.55rem .8rem', fontSize: '.8rem', marginBottom: 10 }}>
          {msg}
        </div>
      )}
      {rows.length === 0 && (
        <div style={{ color: '#555', fontSize: '.8rem', marginBottom: 6 }}>
          Nothing yet. The home page shows the old placeholder content until the first one is published.
        </div>
      )}
      {rows.map((row, i) => (
        <ReviewRow
          key={row.id}
          row={row}
          index={i}
          total={rows.length}
          kind={kind}
          secret={secret}
          onChange={replace}
          onRemove={remove}
          onMove={move}
          onError={onError}
        />
      ))}
      <AddForm kind={kind} secret={secret} onCreated={(row) => setRows((rs) => [...rs, row])} onUpdated={replace} onError={onError} />
    </div>
  )
}
