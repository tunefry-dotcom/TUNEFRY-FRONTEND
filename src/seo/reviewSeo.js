// SEO for artist reviews of Tunefry: titles, descriptions and JSON-LD for
// /reviews/{slug} and /reviews. Pure functions (unit-tested).
//
// Google never shows star snippets for reviews a business hosts about itself
// ("self-serving" rule), so there is deliberately no AggregateRating here. What
// the markup buys: indexable per-artist pages for "tunefry review" searches,
// video results via VideoObject, and clear Review/Person entities for AI answers.
import { SITE_URL } from './head'

export const ORG_ID = `${SITE_URL}/#organization`

const ORG_REF = { '@type': 'Organization', '@id': ORG_ID, name: 'Tunefry', url: `${SITE_URL}/` }

export const reviewPath = (slug) => `/reviews/${slug}`

export function truncate(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.lastIndexOf(' ', max - 1)
  return clean.slice(0, cut > max * 0.5 ? cut : max - 1) + '…'
}

export function reviewTitle(r) {
  const name = (r.artist_name || 'Artist').trim()
  const suffix = r.kind === 'showcase' ? 'Video Testimonial' : 'Artist Testimonial'
  const full = `${name} Tunefry Review: ${suffix}`
  if (full.length <= 60) return full
  const short = `${name} Tunefry Review`
  return short.length <= 60 ? short : `${truncate(name, 44)} Tunefry Review`
}

const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a')

export function reviewLead(r) {
  const name = (r.artist_name || 'This artist').trim()
  const genre = (r.genre || '').trim()
  const city = (r.city || '').trim()
  if (genre && city) return `${name}, ${article(genre)} ${genre} artist from ${city},`
  if (genre) return `${name}, ${article(genre)} ${genre} artist,`
  if (city) return `${name}, an independent artist from ${city},`
  return name
}

export function reviewDescription(r, max = 158) {
  const lead = `${reviewLead(r)} reviews Tunefry music distribution`
  const text = (r.review_text || '').replace(/\s+/g, ' ').trim()
  if (!text) return truncate(`${lead}.`, max)
  const room = max - lead.length - 4 // `: "` + `"`
  if (room < 25) return truncate(`${lead}.`, max)
  return `${lead}: "${truncate(text, room)}"`
}

export function reviewH1(r) {
  const name = (r.artist_name || 'Artist').trim()
  return `${name}${/s$/i.test(name) ? '’' : '’s'} Tunefry Review`
}

/** Seconds → ISO 8601 duration (PT1M5S). */
export function isoDuration(seconds) {
  const s = Math.round(Number(seconds) || 0)
  if (s <= 0) return null
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${sec || (!h && !m) ? `${sec}S` : ''}`
}

function author(r) {
  const spotify = r.artist_spotify_url || ''
  return {
    '@type': 'Person',
    name: truncate(r.artist_name || 'Tunefry artist', 99),
    ...(spotify ? { url: spotify, sameAs: [spotify] } : {}),
    ...(r.artist_image_url ? { image: r.artist_image_url } : {}),
  }
}

export function reviewJsonLd(r) {
  const url = `${SITE_URL}${reviewPath(r.slug)}`
  const date = r.published_at || r.updated_at || undefined
  const hasVideo = r.kind === 'showcase' && r.video_url
  const graph = []

  graph.push({
    '@type': 'Review',
    '@id': `${url}#review`,
    name: `${(r.artist_name || 'Artist').trim()} – Tunefry Review`,
    url,
    itemReviewed: ORG_REF,
    author: author(r),
    reviewBody: (r.review_text || '').trim() || undefined,
    ...(date ? { datePublished: date } : {}),
    ...(r.rating ? { reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 } } : {}),
    ...(hasVideo ? { associatedMedia: { '@id': `${url}#video` } } : {}),
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-IN',
  })

  if (hasVideo) {
    graph.push({
      '@type': 'VideoObject',
      '@id': `${url}#video`,
      name: `${(r.artist_name || 'Artist').trim()} – Tunefry Review`,
      description: reviewDescription(r, 300),
      thumbnailUrl: [r.cover_image_url].filter(Boolean),
      ...(date ? { uploadDate: date } : {}),
      contentUrl: r.video_url,
      ...(isoDuration(r.video_duration_s) ? { duration: isoDuration(r.video_duration_s) } : {}),
      creator: author(r),
      publisher: { '@id': ORG_ID },
      inLanguage: 'en-IN',
    })
  }

  graph.push({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Tunefry Reviews', item: `${SITE_URL}/reviews` },
      { '@type': 'ListItem', position: 3, name: reviewH1(r), item: url },
    ],
  })

  return { '@context': 'https://schema.org', '@graph': graph }
}

export function reviewSeo(r) {
  return {
    title: reviewTitle(r),
    description: reviewDescription(r),
    path: reviewPath(r.slug),
    image: r.cover_image_url || r.artist_image_url || undefined,
    type: r.kind === 'showcase' && r.video_url ? 'video.other' : 'article',
    jsonLd: reviewJsonLd(r),
  }
}

export function reviewsIndexJsonLd(list) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/reviews#page`,
        url: `${SITE_URL}/reviews`,
        name: 'Tunefry Reviews: What Independent Artists Say',
        about: ORG_REF,
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'ItemList',
        itemListElement: (list || []).map((r, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}${reviewPath(r.slug)}`,
          name: reviewH1(r),
        })),
      },
    ],
  }
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'TF'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0][1] || '')).toUpperCase()
}
