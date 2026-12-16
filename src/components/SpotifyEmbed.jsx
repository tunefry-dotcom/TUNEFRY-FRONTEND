export function spotifyEmbedUrl(url) {
  if (!url) return null
  const m = url.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|artist|playlist)\/([A-Za-z0-9]+)/)
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator&theme=0` : null
}

export default function SpotifyEmbed({ url, height = 152, title = 'Spotify player' }) {
  const src = spotifyEmbedUrl(url)
  if (!src) return null
  return (
    <iframe
      style={{ borderRadius: '10px', display: 'block' }}
      src={src}
      title={title}
      width="100%"
      height={height}
      frameBorder="0"
      loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    />
  )
}
