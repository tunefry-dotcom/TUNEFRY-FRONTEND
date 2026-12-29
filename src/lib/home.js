import { API_BASE as BASE } from './config.js'

export async function getHomeContent() {
  try {
    const res = await fetch(`${BASE}/home/content`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function updateHomeContent(secret, data) {
  const res = await fetch(`${BASE}/admin/home`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Secret': secret },
    body: JSON.stringify(data),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.detail || 'Save failed')
  return json
}

export async function uploadArtistImage(secret, file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/admin/home/artist-image`, {
    method: 'POST',
    headers: { 'X-Admin-Secret': secret },
    body: form,
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.detail || 'Upload failed')
  return json.url
}

// Headline numbers shown on the public site, login and signup. The admin edits them in
// Master Home; these are the shipped values used until that loads (or if it fails).
export const DEFAULT_SITE_NUMBERS = { platforms: '100+', artists: '3K+' }

// "3K+" -> ['3K', '+'] so the number keeps its highlight and the suffix stays plain.
export const splitHeadline = (v) => { const m = String(v).match(/^([\d.,]+[KkMm]?)(.*)$/); return m ? [m[1], m[2]] : [String(v), ''] }

let siteNumbersPromise = null
export function getSiteNumbers() {
  if (!siteNumbersPromise) {
    siteNumbersPromise = getHomeContent()
      .then((d) => ({ ...DEFAULT_SITE_NUMBERS, ...(d?.site_numbers || {}) }))
      .catch(() => DEFAULT_SITE_NUMBERS)
  }
  return siteNumbersPromise
}
