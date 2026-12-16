import { useEffect } from 'react'
import { setLenis } from '../lib/smoothScroll'

// Inertial wheel/trackpad smoothing for the public marketing pages.
// Mounted by PublicLayout only, so the dashboard, uploads and admin keep
// native scrolling. Lenis is loaded after hydration so it stays out of the
// first bundle, and it is skipped for reduced-motion users.
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let lenis = null
    let raf = 0
    let cancelled = false

    import('lenis').then(({ default: Lenis }) => {
      if (cancelled) return
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: true })
      setLenis(lenis)
      const loop = (t) => { lenis.raf(t); raf = requestAnimationFrame(loop) }
      raf = requestAnimationFrame(loop)
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      if (lenis) lenis.destroy()
      setLenis(null)
    }
  }, [])

  return null
}
