import { useEffect, useRef } from 'react'
import { ADSENSE_CLIENT } from '../lib/ads'

// One responsive AdSense display unit. Renders nothing when `slot` is empty.
// The adsbygoogle.js script is loaded once in index.html; pushing to the queue
// before it finishes loading is fine, it processes the queue on load.
//
// An <ins> cannot be refilled, so give each page its own instance with a key
// (e.g. key={slug}) and it is remounted when the page changes.
export default function AdSlot({ slot, style }) {
  const pushed = useRef(false)

  useEffect(() => {
    if (!slot || pushed.current) return
    pushed.current = true
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // An ad blocker or a failed script load must never break the page.
    }
  }, [slot])

  if (!slot) return null

  return (
    <aside aria-label="Advertisement" style={{ margin: '32px 0', textAlign: 'center', minHeight: 100, ...style }}>
      <div style={{ fontSize: 10, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--t3)', marginBottom: 6 }}>
        Advertisement
      </div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  )
}
