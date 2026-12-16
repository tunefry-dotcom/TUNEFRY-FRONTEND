import { describe, expect, it } from 'vitest'
import {
  isoDuration,
  reviewDescription,
  reviewH1,
  reviewJsonLd,
  reviewTitle,
  reviewsIndexJsonLd,
} from '../src/seo/reviewSeo.js'
import { buildSitemap } from '../server/sitemap.js'

const showcase = {
  slug: 'gold-doz-tunefry-review',
  kind: 'showcase',
  artist_name: 'Gold Doz',
  artist_spotify_url: 'https://open.spotify.com/artist/0gxyHStUsqpMadRV0Di1Qt',
  track_name: 'Tere Bina',
  cover_image_url: 'https://api.tunefry.com/reviews/media/reviews/gold-doz-tunefry-review.jpg',
  genre: 'Indie',
  city: 'Delhi',
  review_text: 'Tunefry got my song on Spotify and JioSaavn in a day, and the WhatsApp support actually answers.',
  rating: 5,
  video_url: 'https://api.tunefry.com/reviews/media/reviews/gold-doz-tunefry-review.mp4',
  video_duration_s: 65,
  published_at: '2026-12-16T10:00:00+00:00',
  updated_at: '2026-12-16T11:00:00+00:00',
}

const quote = {
  slug: 'priya-kaur-tunefry-review',
  kind: 'quote',
  artist_name: 'Priya Kaur',
  review_text: 'Switched distributors without losing a single stream.',
  published_at: '2026-12-16T10:00:00+00:00',
}

describe('review SEO text', () => {
  it('builds keyword-first titles within 60 characters', () => {
    expect(reviewTitle(showcase)).toBe('Gold Doz Tunefry Review: Video Testimonial')
    expect(reviewTitle(quote)).toBe('Priya Kaur Tunefry Review: Artist Testimonial')
    const long = reviewTitle({ ...quote, artist_name: 'A Very Long Artist Name That Keeps Going Forever And Ever' })
    expect(long.length).toBeLessThanOrEqual(60)
    expect(long).toMatch(/Tunefry Review$/)
  })

  it('writes a meta description under 160 characters with genre, city and the quote', () => {
    const d = reviewDescription(showcase)
    expect(d.length).toBeLessThanOrEqual(160)
    expect(d.startsWith('Gold Doz, an Indie artist from Delhi, reviews Tunefry music distribution: "')).toBe(true)
    expect(reviewDescription(quote)).toBe(
      'Priya Kaur reviews Tunefry music distribution: "Switched distributors without losing a single stream."',
    )
  })

  it('makes the H1 possessive', () => {
    expect(reviewH1(showcase)).toBe('Gold Doz’s Tunefry Review')
    expect(reviewH1({ artist_name: 'Arjun Das' })).toBe('Arjun Das’ Tunefry Review')
  })

  it('formats ISO 8601 durations', () => {
    expect(isoDuration(65)).toBe('PT1M5S')
    expect(isoDuration(3600)).toBe('PT1H')
    expect(isoDuration(42)).toBe('PT42S')
    expect(isoDuration(0)).toBeNull()
  })
})

describe('review JSON-LD', () => {
  it('marks a video review as Review + VideoObject of the Tunefry Organization, with no AggregateRating', () => {
    const ld = reviewJsonLd(showcase)
    const types = ld['@graph'].map((n) => n['@type'])
    expect(types).toEqual(['Review', 'VideoObject', 'BreadcrumbList'])
    const [review, video] = ld['@graph']
    expect(review.itemReviewed).toMatchObject({ '@type': 'Organization', name: 'Tunefry' })
    expect(review.author).toMatchObject({ '@type': 'Person', name: 'Gold Doz', sameAs: [showcase.artist_spotify_url] })
    expect(review.reviewRating).toMatchObject({ ratingValue: 5, bestRating: 5 })
    expect(video).toMatchObject({
      name: 'Gold Doz – Tunefry Review',
      contentUrl: showcase.video_url,
      thumbnailUrl: [showcase.cover_image_url],
      uploadDate: showcase.published_at,
      duration: 'PT1M5S',
    })
    expect(JSON.stringify(ld)).not.toContain('AggregateRating')
  })

  it('omits VideoObject and rating for a text review without them', () => {
    const ld = reviewJsonLd(quote)
    expect(ld['@graph'].map((n) => n['@type'])).toEqual(['Review', 'BreadcrumbList'])
    expect(ld['@graph'][0].reviewRating).toBeUndefined()
  })

  it('lists every review on the index page', () => {
    const ld = reviewsIndexJsonLd([showcase, quote])
    const list = ld['@graph'].find((n) => n['@type'] === 'ItemList')
    expect(list.itemListElement.map((i) => i.url)).toEqual([
      'https://www.tunefry.com/reviews/gold-doz-tunefry-review',
      'https://www.tunefry.com/reviews/priya-kaur-tunefry-review',
    ])
  })
})

describe('sitemap', () => {
  it('adds review URLs, with a video entry only for showcase reviews', () => {
    const xml = buildSitemap(['/'], [], [showcase, quote])
    expect(xml).toContain('xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"')
    expect(xml).toContain('<loc>https://www.tunefry.com/reviews/gold-doz-tunefry-review</loc><lastmod>2026-12-16</lastmod><video:video>')
    expect(xml).toContain('<video:content_loc>https://api.tunefry.com/reviews/media/reviews/gold-doz-tunefry-review.mp4</video:content_loc>')
    expect(xml).toContain('<video:duration>65</video:duration>')
    expect(xml).toContain('<loc>https://www.tunefry.com/reviews/priya-kaur-tunefry-review</loc><lastmod>2026-12-16</lastmod></url>')
    expect(xml.match(/<video:video>/g)).toHaveLength(1)
  })
})
