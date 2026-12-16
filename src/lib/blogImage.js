// Tunefry Daily images: WebP only (smaller, faster LCP, indexed natively by
// Google). The server checks the file's bytes too; this is the friendly
// first line. File names are set on the server: blog/{artist}-{title}-blog-xxxxxx.webp

export const MAX_BLOG_IMAGE_BYTES = 5 * 1024 * 1024
export const BLOG_IMAGE_ACCEPT = 'image/webp,.webp'
export const WEBP_HINT = 'WebP only: it loads faster and ranks better on Google. Convert a JPG/PNG for free at squoosh.app.'

export function validateBlogImage(file) {
  if (!file) return 'Please choose an image.'
  const isWebp = file.type === 'image/webp' || (!file.type && /\.webp$/i.test(file.name || ''))
  if (!isWebp) return `That file isn't WebP. ${WEBP_HINT}`
  if (file.size > MAX_BLOG_IMAGE_BYTES) return 'Image must be under 5 MB.'
  return ''
}

export function blogImageAlt(authorName, title) {
  const t = String(title || '').trim()
  const a = String(authorName || '').trim()
  return (a ? `${a} – ${t}` : t).slice(0, 200)
}
