// Artist reviews of Tunefry: public reads (home cards, /reviews pages) and the
// admin calls used by Secret Panel → Master Home.
import { API_BASE as BASE } from './config.js'

export async function getReviews(kind) {
  const qs = kind ? `?kind=${encodeURIComponent(kind)}` : ''
  const res = await fetch(`${BASE}/reviews${qs}`)
  if (!res.ok) throw new Error(`reviews: HTTP ${res.status}`)
  return res.json()
}

export async function getReview(slug) {
  const res = await fetch(`${BASE}/reviews/${encodeURIComponent(slug)}`)
  if (res.status === 404) throw new Error('404 not found')
  if (!res.ok) throw new Error(`review: HTTP ${res.status}`)
  return res.json()
}

// ── Admin ──────────────────────────────────────────────────────────────────

export class AdminSessionError extends Error {}

function detailText(detail, fallback) {
  if (typeof detail === 'string' && detail) return detail
  if (Array.isArray(detail) && detail.length) return detail.map((d) => d.msg).join('; ')
  return fallback
}

async function adminFetch(secret, path, { method = 'GET', body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'X-Admin-Secret': secret,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 403) throw new AdminSessionError('Session expired')
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(detailText(json.detail, `Request failed (${res.status})`))
  return json
}

export const adminListReviews = (secret) => adminFetch(secret, '/admin/reviews')
export const adminSpotifyLookup = (secret, url, kind) =>
  adminFetch(secret, '/admin/reviews/spotify-lookup', { method: 'POST', body: { url, kind } })
export const adminCreateReview = (secret, data) => adminFetch(secret, '/admin/reviews', { method: 'POST', body: data })
export const adminUpdateReview = (secret, id, data) =>
  adminFetch(secret, `/admin/reviews/${id}`, { method: 'PATCH', body: data })
export const adminDeleteReview = (secret, id) => adminFetch(secret, `/admin/reviews/${id}`, { method: 'DELETE' })
export const adminReorderReviews = (secret, ids) =>
  adminFetch(secret, '/admin/reviews/order', { method: 'PUT', body: { ids } })

/** Read a local video's duration (seconds) from its metadata, or null. */
export function readVideoDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const v = document.createElement('video')
    v.preload = 'metadata'
    const done = (val) => { URL.revokeObjectURL(url); resolve(val) }
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : null)
    v.onerror = () => done(null)
    v.src = url
  })
}

/** Upload a testimonial video with progress (XHR — fetch has no upload progress). */
export function adminUploadReviewVideo(secret, id, file, durationS, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData()
    form.append('file', file)
    if (durationS) form.append('duration_s', String(durationS))
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${BASE}/admin/reviews/${id}/video`)
    xhr.setRequestHeader('X-Admin-Secret', secret)
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total) }
    xhr.onload = () => {
      let json = {}
      try { json = JSON.parse(xhr.responseText) } catch { /* non-JSON error page */ }
      if (xhr.status === 403) return reject(new AdminSessionError('Session expired'))
      if (xhr.status >= 200 && xhr.status < 300) return resolve(json)
      reject(new Error(detailText(json.detail, `Upload failed (${xhr.status})`)))
    }
    xhr.onerror = () => reject(new Error('Upload interrupted. Check your connection and try again.'))
    xhr.send(form)
  })
}
