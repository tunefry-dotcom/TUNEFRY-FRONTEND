/**
 * Client-side file validation utilities for submission forms.
 * Files are uploaded server-side (FastAPI → R2) — only validation happens here.
 */

/*
 * File-type rule — MUST match resolve_ext() in the backend
 * (app/core/r2_client.py): accept a known extension, an alias of one
 * (.jfif → .jpg …), or else a known MIME type. When the two sides disagreed,
 * files passed here but were rejected by the server on every retry.
 */
const ALLOWED_EXTS = { cover: ['.jpg', '.jpeg', '.png'], audio: ['.wav', '.mp3', '.flac'] }
const EXT_ALIASES = {
  '.jfif': '.jpg', '.jpe': '.jpg', '.pjpeg': '.jpg', '.pjp': '.jpg',
  '.wave': '.wav',
  '.mpga': '.mp3', '.mp2a': '.mp3',
}
const MIME_TO_EXT = {
  'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/pjpeg': '.jpg', 'image/png': '.png',
  'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/wave': '.wav', 'audio/vnd.wave': '.wav',
  'audio/mpeg': '.mp3', 'audio/mp3': '.mp3',
  'audio/flac': '.flac', 'audio/x-flac': '.flac',
}

/** Canonical extension for `file`, or null if the server would reject it. */
export function resolveExt(file, kind) {
  const name = (file?.name || '').trim().toLowerCase()
  const dot = name.lastIndexOf('.')
  let ext = dot > 0 ? name.slice(dot) : ''
  ext = EXT_ALIASES[ext] || ext
  if (ALLOWED_EXTS[kind].includes(ext)) return ext
  const byMime = MIME_TO_EXT[(file?.type || '').split(';')[0].trim().toLowerCase()]
  return ALLOWED_EXTS[kind].includes(byMime) ? byMime : null
}

/**
 * Validate cover art file.
 * Resolves on pass, rejects with a human-readable error string.
 * Rules: JPEG or PNG, exactly 3000×3000 px.
 */
export function validateCoverArt(file) {
  if (!file) return Promise.reject('Cover art is required.')
  if (!resolveExt(file, 'cover')) {
    return Promise.reject('Cover art must be a JPEG or PNG image.')
  }
  if (!file.size) return Promise.reject('This image file is empty. Please choose it again.')
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      if (img.width !== 3000 || img.height !== 3000) {
        reject(`Cover art must be exactly 3000×3000 px (yours is ${img.width}×${img.height} px).`)
      } else {
        resolve(null)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject('Could not read image. Please try a different file.')
    }
    img.src = url
  })
}

/**
 * Validate audio file type (WAV / MP3 / FLAC only).
 * Returns an error string, or null on pass.
 */
export function validateAudioFile(file) {
  if (!file) return 'Audio file is required.'
  if (!resolveExt(file, 'audio')) {
    return 'Audio must be a WAV, MP3, or FLAC file.'
  }
  if (!file.size) return 'This audio file is empty. Please choose it again.'
  return null
}

/**
 * Turn a /submissions/* fetch Response into JSON, or throw an Error whose
 * message is what the artist should see. FastAPI puts the reason in
 * `detail` (not `message`) — reading `message` hid every server error behind
 * a generic "Submission failed".
 */
export async function readSubmissionResponse(res) {
  if (res.ok) return res.json().catch(() => ({}))
  let body = {}
  try { body = await res.json() } catch { /* non-JSON, e.g. a proxy error page */ }
  let detail = ''
  if (typeof body.detail === 'string') detail = body.detail
  else if (Array.isArray(body.detail)) detail = body.detail.map((d) => d?.msg).filter(Boolean).join('; ')
  else if (body.detail && typeof body.detail === 'object') {
    // Structured errors from the paywall guards (see backend submissions/limits.py, billing/dependencies.py).
    if (body.detail.error === 'release_quota_exceeded') {
      detail = body.detail.plan === 'free'
        ? `You have used all ${body.detail.max_releases ?? 10} releases on the Free plan. Choose a paid plan on the Plans page to release more.`
        : 'Your Single Song plan has been used for one release. Choose a plan on the Plans page to release again.'
    } else if (body.detail.error === 'plan_upgrade_required') {
      detail = 'This feature is not available on your current plan. Please upgrade to continue.'
    }
  }
  if (!detail && res.status === 401) detail = 'Your session has expired. Please log in again, then resubmit.'
  if (!detail && res.status === 413) detail = 'Your files are too large to upload. Please use smaller files.'
  const err = new Error(detail || body.message || `Submission failed (server error ${res.status}). Please try again.`)
  err.status = res.status
  throw err
}

/** Human-readable message for a failed submission (server or network error). */
export function submissionErrorMessage(err, formData) {
  if (err instanceof TypeError) {
    // fetch() itself failed: connection dropped / timed out mid-upload.
    let bytes = 0
    try { for (const [, v] of formData?.entries?.() ?? []) if (v instanceof Blob) bytes += v.size } catch { /* ignore */ }
    const mb = bytes ? ` (${(bytes / (1024 * 1024)).toFixed(0)} MB)` : ''
    return `Upload interrupted${mb}. Please check your internet connection and try again.`
  }
  return (err && err.message) || 'Submission failed. Please try again.'
}

/**
 * Upload a file to R2 via the backend API.
 * The actual upload is handled server-side (FastAPI → R2).
 * This is a placeholder — replace with real implementation when backend is ready.
 */
export async function uploadToR2(file, path) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('path', path ?? '')
  const res = await fetch('/api/upload/r2', { method: 'POST', body: formData, credentials: 'include' })
  if (!res.ok) throw new Error(`Upload failed: ${res.statusText}`)
  return res.json()
}
