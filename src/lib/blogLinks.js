// Link rules shared by the article renderer and the editor. safeHref is the only
// gate: anything it rejects (javascript:, data:, //host, ...) is shown as text.

const OWN_HOSTS = new Set(['tunefry.com', 'www.tunefry.com'])

export function safeHref(url) {
  const href = String(url || '').trim()
  if (!href || /[\s\u0000-\u001f\\]/.test(href)) return null
  if (/^https?:\/\/[^/]/i.test(href) || /^mailto:[^@]+@/i.test(href)) return href
  if (href.startsWith('#') || (href.startsWith('/') && !href.startsWith('//'))) return href
  return null
}

export function isExternalUrl(href) {
  if (!/^https?:/i.test(href)) return false
  try { return !OWN_HOSTS.has(new URL(href).hostname.toLowerCase()) } catch { return true }
}

// "example.com/x" typed without a scheme is meant as a web address.
export function normalizeUrl(raw) {
  const url = String(raw || '').trim()
  return /^[\w-]+(\.[\w-]+)+(\/|\?|#|$)/.test(url) ? `https://${url}` : url
}

export function linkMarkdown(text, href, nofollow = false) {
  const label = text.trim().replace(/[[\]]/g, '')
  const url = href.replace(/\(/g, '%28').replace(/\)/g, '%29')
  return `[${label}](${url}${nofollow ? ' "nofollow"' : ''})`
}
