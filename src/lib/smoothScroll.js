// Holds the active Lenis instance (only exists on public marketing pages).
let instance = null

export function setLenis(l) { instance = l }

// Jump to the top without animation (used on route change).
export function scrollTopInstant() {
  if (instance) instance.scrollTo(0, { immediate: true, force: true })
  else window.scrollTo(0, 0)
}
